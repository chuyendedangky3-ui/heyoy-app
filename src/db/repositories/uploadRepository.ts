import { getDatabaseConnection } from '../database';
import { UploadQueueItem } from '@/types/upload';
import { UploadStatus } from '@/types/media';
import * as Crypto from 'expo-crypto';

export class UploadRepository {
  private static async getDb() {
    return await getDatabaseConnection();
  }

  static async getNextPendingItems(limit = 5): Promise<UploadQueueItem[]> {
    const db = await this.getDb();
    const now = Date.now();
    
    const rows = await db.getAllAsync<any>(
      `SELECT * FROM upload_queue 
       WHERE status IN ('PENDING', 'FAILED') 
         AND attempt_count < max_attempts 
         AND (next_retry_at IS NULL OR next_retry_at <= ?)
       ORDER BY priority DESC, created_at ASC 
       LIMIT ?`,
      [now, limit]
    );

    return rows.map((r) => ({
      id: r.id,
      mediaFileId: r.media_file_id,
      entryId: r.entry_id,
      priority: r.priority,
      status: r.status,
      attemptCount: r.attempt_count,
      maxAttempts: r.max_attempts,
      nextRetryAt: r.next_retry_at ? new Date(r.next_retry_at).toISOString() : undefined,
      lastError: r.last_error || undefined,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    }));
  }

  static async updateStatus(
    id: string,
    status: UploadStatus,
    attemptCount?: number,
    nextRetryAt?: number,
    lastError?: string
  ): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();

    if (status === 'COMPLETED') {
      // Remove from queue on completion or keep but mark complete?
      // Usually keeping it marked as completed, or deleting it, is fine. Let's update its status.
      await db.runAsync(
        `UPDATE upload_queue 
         SET status = ?, updated_at = ? 
         WHERE id = ?`,
        [status, now, id]
      );
    } else {
      await db.runAsync(
        `UPDATE upload_queue 
         SET status = ?, 
             attempt_count = COALESCE(?, attempt_count), 
             next_retry_at = ?, 
             last_error = ?, 
             updated_at = ? 
         WHERE id = ?`,
        [status, attemptCount ?? null, nextRetryAt ?? null, lastError ?? null, now, id]
      );
    }
  }

  static async logSync(
    eventType: string,
    mediaId?: string,
    accountId?: string,
    details?: any
  ): Promise<void> {
    const db = await this.getDb();
    const id = Crypto.randomUUID();
    const now = Date.now();
    const detailsStr = details ? JSON.stringify(details) : null;

    await db.runAsync(
      `INSERT INTO sync_log (id, event_type, media_id, account_id, details, created_at) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, eventType, mediaId || null, accountId || null, detailsStr, now]
    );
  }

  static async resetFailedQueue(): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    await db.runAsync(
      `UPDATE upload_queue 
       SET status = 'PENDING', attempt_count = 0, next_retry_at = NULL, updated_at = ?
       WHERE status = 'FAILED'`,
      [now]
    );
  }

  static async deleteByMediaId(mediaFileId: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(`DELETE FROM upload_queue WHERE media_file_id = ?`, [mediaFileId]);
  }
}
