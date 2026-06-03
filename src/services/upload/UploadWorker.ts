import NetInfo from '@react-native-community/netinfo';
import { UploadRepository } from '@/db/repositories/uploadRepository';
import { MediaRepository } from '@/db/repositories/mediaRepository';
import { DriveRepository } from '@/db/repositories/driveRepository';
import { DriveService } from '@/services/drive/DriveService';
import { getMimeType, getFileName, fileExists } from '@/utils/fileUtils';
import { CONFIG } from '@/constants/config';
import { UploadStatus } from '@/types/media';

type ProgressCallback = (mediaFileId: string, progress: number) => void;
type WorkerStateCallback = (isRunning: boolean) => void;

export class UploadWorker {
  private static isRunning = false;
  private static progressCallbacks: Set<ProgressCallback> = new Set();
  private static stateCallbacks: Set<WorkerStateCallback> = new Set();
  private static stopRequested = false;

  static subscribeToProgress(cb: ProgressCallback) {
    this.progressCallbacks.add(cb);
    return () => this.progressCallbacks.delete(cb);
  }

  static subscribeToState(cb: WorkerStateCallback) {
    this.stateCallbacks.add(cb);
    cb(this.isRunning);
    return () => this.stateCallbacks.delete(cb);
  }

  private static notifyState(running: boolean) {
    this.isRunning = running;
    for (const cb of this.stateCallbacks) {
      try { cb(running); } catch {}
    }
  }

  private static notifyProgress(mediaFileId: string, progress: number) {
    for (const cb of this.progressCallbacks) {
      try { cb(mediaFileId, progress); } catch {}
    }
  }

  static async start(): Promise<void> {
    if (this.isRunning) return;
    this.stopRequested = false;
    
    // Check network status
    const netState = await NetInfo.fetch();
    if (!netState.isConnected) {
      console.log('[UploadWorker] No network connection. Skipping worker execution.');
      return;
    }

    this.notifyState(true);
    
    try {
      await this.processQueue();
    } catch (e) {
      console.error('[UploadWorker] Error processing queue:', e);
    } finally {
      this.notifyState(false);
    }
  }

  static stop(): void {
    this.stopRequested = true;
  }

  private static async processQueue(): Promise<void> {
    console.log('[UploadWorker] Starting queue processing loop...');
    
    while (!this.stopRequested) {
      // 1. Fetch next batch of pending queue items
      const items = await UploadRepository.getNextPendingItems(CONFIG.UPLOAD_BATCH_SIZE);
      if (items.length === 0) {
        console.log('[UploadWorker] Queue is empty. Stopping worker.');
        break;
      }

      // Check network status before each batch
      const netState = await NetInfo.fetch();
      if (!netState.isConnected) {
        console.log('[UploadWorker] Lost network connection. Pausing worker.');
        break;
      }

      console.log(`[UploadWorker] Processing batch of ${items.length} items.`);

      // Process items concurrently or sequentially.
      // We will process sequentially to avoid resource contention and maintain account switching order.
      for (const item of items) {
        if (this.stopRequested) break;
        await this.processItem(item);
      }
    }
  }

  private static async processItem(item: any): Promise<void> {
    console.log(`[UploadWorker] Processing queue item: ${item.id} for media: ${item.mediaFileId}`);
    
    // 1. Update queue & media status to UPLOADING
    await UploadRepository.updateStatus(item.id, 'UPLOADING');
    await MediaRepository.updateUploadStatus(item.mediaFileId, 'UPLOADING');
    this.notifyProgress(item.mediaFileId, 0.1);

    // 2. Fetch media details
    const media = await MediaRepository.getById(item.mediaFileId);
    if (!media) {
      console.error(`[UploadWorker] Media file not found in DB: ${item.mediaFileId}`);
      await UploadRepository.updateStatus(item.id, 'FAILED', item.attemptCount + 1, undefined, 'Media file record missing');
      await MediaRepository.updateUploadStatus(item.mediaFileId, 'FAILED', undefined, undefined, undefined, 'Media file record missing');
      return;
    }

    // Check if local file exists
    const exists = await fileExists(media.localPath);
    if (!exists) {
      console.error(`[UploadWorker] Local file does not exist: ${media.localPath}`);
      await UploadRepository.updateStatus(item.id, 'FAILED', item.attemptCount + 1, undefined, 'Local file not found');
      await MediaRepository.updateUploadStatus(item.mediaFileId, 'FAILED', undefined, undefined, undefined, 'Local file not found');
      return;
    }

    // 3. Find connected Google Drive accounts
    let accounts = await DriveRepository.getAll(true); // Active accounts ordered by priority
    if (accounts.length === 0) {
      const errorMsg = 'No active Google Drive accounts connected';
      console.error(`[UploadWorker] ${errorMsg}`);
      
      const nextAttempt = item.attemptCount + 1;
      const backoffDelay = CONFIG.RETRY_INITIAL_DELAY_MS * Math.pow(CONFIG.RETRY_BACKOFF_MULTIPLIER, item.attemptCount);
      const nextRetryAt = Date.now() + backoffDelay;

      await UploadRepository.updateStatus(item.id, 'FAILED', nextAttempt, nextRetryAt, errorMsg);
      await MediaRepository.updateUploadStatus(item.mediaFileId, 'FAILED', undefined, undefined, undefined, errorMsg);
      return;
    }

    let uploadSuccess = false;
    let driveFileId = '';
    let drivePath = '';
    let usedAccountId = '';
    let lastUploadError = '';

    // Loop through accounts in priority order until one succeeds
    for (const account of accounts) {
      if (this.stopRequested) break;
      
      console.log(`[UploadWorker] Attempting upload to account: ${account.email} (Priority: ${account.priority})`);
      usedAccountId = account.id;

      try {
        // Upload the file
        const mimeType = getMimeType(media.localPath);
        const fileName = getFileName(media.localPath);
        
        const result = await DriveService.uploadMediaFile(
          account.id,
          media.localPath,
          fileName,
          mimeType,
          new Date(media.createdAt)
        );

        driveFileId = result.driveFileId;
        drivePath = result.drivePath;
        uploadSuccess = true;
        
        // Log sync success
        await UploadRepository.logSync('UPLOAD_OK', media.id, account.id, { fileName, drivePath });
        
        // Break out of the accounts loop
        break;
      } catch (error: any) {
        console.error(`[UploadWorker] Upload failed for account ${account.email}:`, error.message);
        
        // Detect storage full or quota limits
        const isQuotaExceeded = 
          error.response?.status === 403 || 
          (error.message && error.message.toLowerCase().includes('quota')) ||
          (error.response?.data?.error?.message && error.response.data.error.message.toLowerCase().includes('quota'));

        if (isQuotaExceeded) {
          console.warn(`[UploadWorker] Storage quota exceeded for ${account.email}. Deactivating account and switching.`);
          await DriveRepository.setAccountActive(account.id, false);
          await UploadRepository.logSync('SWITCH_ACCOUNT', media.id, account.id, { reason: 'quotaExceeded' });
          // Continues to the next account in the loop...
        } else {
          lastUploadError = error.message || 'Unknown network error';
          // For other errors (e.g. transient connection errors), don't immediately switch accounts, just fail the item.
          break;
        }
      }
    }

    if (uploadSuccess) {
      console.log(`[UploadWorker] Upload completed successfully for ${media.id}`);
      await UploadRepository.updateStatus(item.id, 'COMPLETED');
      await MediaRepository.updateUploadStatus(media.id, 'COMPLETED', driveFileId, usedAccountId, drivePath);
      this.notifyProgress(item.mediaFileId, 1.0);
    } else {
      const errorMsg = lastUploadError || 'Quota exceeded on all accounts';
      console.error(`[UploadWorker] Failed to upload ${media.id}: ${errorMsg}`);
      
      const nextAttempt = item.attemptCount + 1;
      const backoffDelay = CONFIG.RETRY_INITIAL_DELAY_MS * Math.pow(CONFIG.RETRY_BACKOFF_MULTIPLIER, item.attemptCount);
      const nextRetryAt = Date.now() + backoffDelay;

      await UploadRepository.updateStatus(item.id, 'FAILED', nextAttempt, nextRetryAt, errorMsg);
      await MediaRepository.updateUploadStatus(item.mediaFileId, 'FAILED', undefined, undefined, undefined, errorMsg);
      this.notifyProgress(item.mediaFileId, 0.0);
      
      await UploadRepository.logSync('UPLOAD_FAIL', media.id, usedAccountId, { error: errorMsg, attempt: nextAttempt });
    }
  }
}
