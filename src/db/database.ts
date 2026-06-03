import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'heyoy.db';

export async function getDatabaseConnection(): Promise<SQLite.SQLiteDatabase> {
  return await SQLite.openDatabaseAsync(DATABASE_NAME);
}

export async function migrateDbIfNeeded(db: SQLite.SQLiteDatabase): Promise<void> {
  const DATABASE_VERSION = 1;
  
  // Create user_version pragma table if it doesn't exist
  const result = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentDbVersion = result?.user_version ?? 0;

  if (currentDbVersion >= DATABASE_VERSION) {
    return;
  }

  // Enable foreign keys
  await db.execAsync('PRAGMA foreign_keys = ON;');

  if (currentDbVersion < 1) {
    await db.withTransactionAsync(async () => {
      // 1. Journal entries table
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS journal_entries (
          id TEXT PRIMARY KEY,
          title TEXT,
          description TEXT,
          location TEXT,
          created_at INTEGER NOT NULL,  -- Unix timestamp in ms
          updated_at INTEGER NOT NULL,
          deleted_at INTEGER,           -- Soft delete
          is_synced INTEGER DEFAULT 0
        );
        CREATE INDEX IF NOT EXISTS idx_entries_created_at ON journal_entries(created_at DESC);
        CREATE INDEX IF NOT EXISTS idx_entries_deleted_at ON journal_entries(deleted_at);
      `);

      // 2. Tags tables
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS tags (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL UNIQUE
        );
        
        CREATE TABLE IF NOT EXISTS entry_tags (
          entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
          tag_id TEXT NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
          PRIMARY KEY (entry_id, tag_id)
        );
      `);

      // 3. Media files table
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS media_files (
          id TEXT PRIMARY KEY,
          entry_id TEXT NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
          type TEXT NOT NULL CHECK(type IN ('photo', 'video')),
          local_path TEXT NOT NULL,
          thumbnail_path TEXT,
          file_size INTEGER,
          duration_ms INTEGER,
          width INTEGER,
          height INTEGER,
          sort_order INTEGER DEFAULT 0,
          created_at INTEGER NOT NULL,
          
          -- Drive sync fields
          drive_file_id TEXT,
          drive_account_id TEXT,
          drive_path TEXT,
          upload_status TEXT DEFAULT 'PENDING' CHECK(upload_status IN ('PENDING', 'UPLOADING', 'COMPLETED', 'FAILED')),
          uploaded_at INTEGER,
          upload_error TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_media_entry_id ON media_files(entry_id);
        CREATE INDEX IF NOT EXISTS idx_media_status ON media_files(upload_status);
        CREATE INDEX IF NOT EXISTS idx_media_created_at ON media_files(created_at DESC);
      `);

      // 4. Upload Queue table
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS upload_queue (
          id TEXT PRIMARY KEY,
          media_file_id TEXT NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
          entry_id TEXT NOT NULL,
          priority INTEGER DEFAULT 0,
          status TEXT DEFAULT 'PENDING' CHECK(status IN ('PENDING', 'UPLOADING', 'COMPLETED', 'FAILED')),
          attempt_count INTEGER DEFAULT 0,
          max_attempts INTEGER DEFAULT 5,
          next_retry_at INTEGER,
          last_error TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_queue_status ON upload_queue(status, priority DESC);
        CREATE INDEX IF NOT EXISTS idx_queue_next_retry ON upload_queue(next_retry_at);
      `);

      // 5. Google Drive accounts table
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS drive_accounts (
          id TEXT PRIMARY KEY,
          email TEXT NOT NULL UNIQUE,
          display_name TEXT,
          priority INTEGER DEFAULT 0,
          is_active INTEGER DEFAULT 1,
          storage_used INTEGER,
          storage_total INTEGER,
          last_checked_at INTEGER,
          created_at INTEGER NOT NULL
        );
      `);

      // 6. Sync Log table
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS sync_log (
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          media_id TEXT,
          account_id TEXT,
          details TEXT,
          created_at INTEGER NOT NULL
        );
      `);

      // Set schema version
      await db.execAsync(`PRAGMA user_version = 1`);
    });
  }
}
