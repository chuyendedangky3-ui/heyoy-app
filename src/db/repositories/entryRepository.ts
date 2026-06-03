import * as SQLite from 'expo-sqlite';
import { getDatabaseConnection } from '../database';
import { JournalEntry, CreateEntryInput } from '@/types/journal';
import { MediaFile } from '@/types/media';
import * as Crypto from 'expo-crypto';

export class EntryRepository {
  private static async getDb() {
    return await getDatabaseConnection();
  }

  static async getAll(includeDeleted = false): Promise<JournalEntry[]> {
    const db = await this.getDb();
    
    // Fetch entries
    const query = includeDeleted
      ? `SELECT * FROM journal_entries ORDER BY created_at DESC`
      : `SELECT * FROM journal_entries WHERE deleted_at IS NULL ORDER BY created_at DESC`;
    
    const rows = await db.getAllAsync<any>(query);
    if (rows.length === 0) return [];

    // Fetch all media in one query
    const mediaRows = await db.getAllAsync<any>(
      `SELECT * FROM media_files ORDER BY sort_order ASC`
    );

    // Fetch all entry tags in one query
    const tagRows = await db.getAllAsync<any>(
      `SELECT et.entry_id, t.name 
       FROM entry_tags et 
       JOIN tags t ON et.tag_id = t.id`
    );

    // Map media and tags by entry ID
    const mediaMap = new Map<string, any[]>();
    for (const m of mediaRows) {
      if (!mediaMap.has(m.entry_id)) {
        mediaMap.set(m.entry_id, []);
      }
      mediaMap.get(m.entry_id)!.push({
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
      });
    }

    const tagMap = new Map<string, string[]>();
    for (const t of tagRows) {
      if (!tagMap.has(t.entry_id)) {
        tagMap.set(t.entry_id, []);
      }
      tagMap.get(t.entry_id)!.push(t.name);
    }

    // Assemble entries
    return rows.map((r) => ({
      id: r.id,
      title: r.title || undefined,
      description: r.description || undefined,
      location: r.location || undefined,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
      deletedAt: r.deleted_at ? new Date(r.deleted_at).toISOString() : undefined,
      tags: tagMap.get(r.id) || [],
      media: mediaMap.get(r.id) || [],
      isSynced: r.is_synced === 1,
    }));
  }

  static async getById(id: string): Promise<JournalEntry | null> {
    const db = await this.getDb();
    
    const entry = await db.getFirstAsync<any>(
      `SELECT * FROM journal_entries WHERE id = ?`,
      [id]
    );
    if (!entry) return null;

    const mediaRows = await db.getAllAsync<any>(
      `SELECT * FROM media_files WHERE entry_id = ? ORDER BY sort_order ASC`,
      [id]
    );

    const tagRows = await db.getAllAsync<any>(
      `SELECT t.name 
       FROM entry_tags et 
       JOIN tags t ON et.tag_id = t.id 
       WHERE et.entry_id = ?`,
      [id]
    );

    const media: MediaFile[] = mediaRows.map((m) => ({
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
    }));

    return {
      id: entry.id,
      title: entry.title || undefined,
      description: entry.description || undefined,
      location: entry.location || undefined,
      createdAt: new Date(entry.created_at).toISOString(),
      updatedAt: new Date(entry.updated_at).toISOString(),
      deletedAt: entry.deleted_at ? new Date(entry.deleted_at).toISOString() : undefined,
      tags: tagRows.map((t) => t.name),
      media,
      isSynced: entry.is_synced === 1,
    };
  }

  static async create(input: CreateEntryInput): Promise<JournalEntry> {
    const db = await this.getDb();
    const entryId = Crypto.randomUUID();
    const now = Date.now();

    await db.withTransactionAsync(async () => {
      // Insert entry
      await db.runAsync(
        `INSERT INTO journal_entries (id, title, description, location, created_at, updated_at, deleted_at, is_synced) 
         VALUES (?, ?, ?, ?, ?, ?, NULL, 0)`,
        [entryId, input.title || null, input.description || null, input.location || null, now, now]
      );

      // Insert media files
      if (input.media && input.media.length > 0) {
        for (let i = 0; i < input.media.length; i++) {
          const mediaItem = input.media[i];
          const mediaId = Crypto.randomUUID();
          await db.runAsync(
            `INSERT INTO media_files (id, entry_id, type, local_path, thumbnail_path, file_size, duration_ms, width, height, sort_order, created_at, upload_status) 
             VALUES (?, ?, ?, ?, NULL, NULL, ?, ?, ?, ?, ?, 'PENDING')`,
            [
              mediaId,
              entryId,
              mediaItem.type,
              mediaItem.localPath,
              mediaItem.durationMs || null,
              mediaItem.width || null,
              mediaItem.height || null,
              i,
              now,
            ]
          );

          // Add to upload queue automatically
          const queueId = Crypto.randomUUID();
          await db.runAsync(
            `INSERT INTO upload_queue (id, media_file_id, entry_id, priority, status, attempt_count, max_attempts, next_retry_at, last_error, created_at, updated_at)
             VALUES (?, ?, ?, 0, 'PENDING', 0, 5, ?, NULL, ?, ?)` ,
            [queueId, mediaId, entryId, now, now, now]
          );
        }
      }

      // Handle tags
      if (input.tags && input.tags.length > 0) {
        for (const tagName of input.tags) {
          const cleanTagName = tagName.trim().toLowerCase();
          if (!cleanTagName) continue;

          // Find or create tag
          let tag = await db.getFirstAsync<{ id: string }>(
            `SELECT id FROM tags WHERE name = ?`,
            [cleanTagName]
          );

          let tagId = tag?.id;
          if (!tagId) {
            tagId = Crypto.randomUUID();
            await db.runAsync(`INSERT INTO tags (id, name) VALUES (?, ?)`, [tagId, cleanTagName]);
          }

          // Link tag
          await db.runAsync(
            `INSERT OR IGNORE INTO entry_tags (entry_id, tag_id) VALUES (?, ?)`,
            [entryId, tagId]
          );
        }
      }
    });

    return (await this.getById(entryId))!;
  }

  static async update(id: string, updates: Partial<Omit<JournalEntry, 'id' | 'media'>>): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();

    await db.withTransactionAsync(async () => {
      // Get current values
      const current = await db.getFirstAsync<any>(
        `SELECT title, description, location FROM journal_entries WHERE id = ?`,
        [id]
      );
      if (!current) throw new Error(`Entry ${id} not found`);

      const title = updates.title !== undefined ? updates.title : current.title;
      const description = updates.description !== undefined ? updates.description : current.description;
      const location = updates.location !== undefined ? updates.location : current.location;

      await db.runAsync(
        `UPDATE journal_entries 
         SET title = ?, description = ?, location = ?, updated_at = ?, is_synced = 0 
         WHERE id = ?`,
        [title || null, description || null, location || null, now, id]
      );

      // Handle tags if provided
      if (updates.tags !== undefined) {
        // Delete existing links
        await db.runAsync(`DELETE FROM entry_tags WHERE entry_id = ?`, [id]);

        for (const tagName of updates.tags) {
          const cleanTagName = tagName.trim().toLowerCase();
          if (!cleanTagName) continue;

          let tag = await db.getFirstAsync<{ id: string }>(
            `SELECT id FROM tags WHERE name = ?`,
            [cleanTagName]
          );

          let tagId = tag?.id;
          if (!tagId) {
            tagId = Crypto.randomUUID();
            await db.runAsync(`INSERT INTO tags (id, name) VALUES (?, ?)`, [tagId, cleanTagName]);
          }

          await db.runAsync(
            `INSERT OR IGNORE INTO entry_tags (entry_id, tag_id) VALUES (?, ?)`,
            [id, tagId]
          );
        }
      }
    });
  }

  static async softDelete(id: string): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    await db.runAsync(
      `UPDATE journal_entries SET deleted_at = ?, updated_at = ?, is_synced = 0 WHERE id = ?`,
      [now, now, id]
    );
  }

  static async restore(id: string): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    await db.runAsync(
      `UPDATE journal_entries SET deleted_at = NULL, updated_at = ?, is_synced = 0 WHERE id = ?`,
      [now, id]
    );
  }

  static async deletePermanently(id: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(`DELETE FROM journal_entries WHERE id = ?`, [id]);
  }

  static async search(query: string): Promise<JournalEntry[]> {
    const db = await this.getDb();
    const cleanQuery = `%${query.trim()}%`;
    const tagQuery = query.trim().toLowerCase();

    // Query entries matching title, description, location OR linked to matching tags
    const rows = await db.getAllAsync<any>(
      `SELECT DISTINCT je.* 
       FROM journal_entries je
       LEFT JOIN entry_tags et ON je.id = et.entry_id
       LEFT JOIN tags t ON et.tag_id = t.id
       WHERE je.deleted_at IS NULL AND (
         je.title LIKE ? OR 
         je.description LIKE ? OR 
         je.location LIKE ? OR
         t.name = ?
       )
       ORDER BY je.created_at DESC`,
      [cleanQuery, cleanQuery, cleanQuery, tagQuery]
    );

    if (rows.length === 0) return [];

    // Filter media and tags
    const entries = await this.getAll(false);
    const matchedIds = new Set(rows.map((r) => r.id));
    return entries.filter((e) => matchedIds.has(e.id));
  }
}
