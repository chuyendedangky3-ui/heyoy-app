import { getDatabaseConnection } from '../database';
import { MediaFile, UploadStatus } from '@/types/media';

export class MediaRepository {
  private static async getDb() {
    return await getDatabaseConnection();
  }

  static async getById(id: string): Promise<MediaFile | null> {
    const db = await this.getDb();
    const m = await db.getFirstAsync<any>(
      `SELECT * FROM media_files WHERE id = ?`,
      [id]
    );
    if (!m) return null;

    return {
      id: m.id,
      entryId: m.entry_id,
      type: m.type,
      localPath: m.local_path,
      thumbnailPath: m.thumbnail_path || undefined,
      fileSize: m.file_size || undefined,
      durationMs: m.duration_ms || undefined,
      width: m.width || undefined,
      height: m.height || undefined,
      sortOrder: m.sort_order,
      createdAt: new Date(m.created_at).toISOString(),
      driveFileId: m.drive_file_id || undefined,
      driveAccountId: m.drive_account_id || undefined,
      drivePath: m.drive_path || undefined,
      uploadStatus: m.upload_status,
      uploadedAt: m.uploaded_at ? new Date(m.uploaded_at).toISOString() : undefined,
      uploadError: m.upload_error || undefined,
    };
  }

  static async updateUploadStatus(
    id: string,
    status: UploadStatus,
    driveFileId?: string,
    driveAccountId?: string,
    drivePath?: string,
    error?: string
  ): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    
    if (status === 'COMPLETED') {
      await db.runAsync(
        `UPDATE media_files 
         SET upload_status = ?, drive_file_id = ?, drive_account_id = ?, drive_path = ?, uploaded_at = ?, upload_error = NULL 
         WHERE id = ?`,
        [status, driveFileId || null, driveAccountId || null, drivePath || null, now, id]
      );
    } else if (status === 'FAILED') {
      await db.runAsync(
        `UPDATE media_files 
         SET upload_status = ?, upload_error = ? 
         WHERE id = ?`,
        [status, error || 'Unknown upload error', id]
      );
    } else {
      await db.runAsync(
        `UPDATE media_files 
         SET upload_status = ? 
         WHERE id = ?`,
        [status, id]
      );
    }
  }

  static async updateThumbnail(id: string, thumbnailPath: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      `UPDATE media_files SET thumbnail_path = ? WHERE id = ?`,
      [thumbnailPath, id]
    );
  }
}
