import { getDatabaseConnection } from '../database';
import { DriveAccount } from '@/types/drive';

export class DriveRepository {
  private static async getDb() {
    return await getDatabaseConnection();
  }

  static async getAll(onlyActive = false): Promise<DriveAccount[]> {
    const db = await this.getDb();
    const query = onlyActive
      ? `SELECT * FROM drive_accounts WHERE is_active = 1 ORDER BY priority ASC`
      : `SELECT * FROM drive_accounts ORDER BY priority ASC`;

    const rows = await db.getAllAsync<any>(query);

    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      displayName: r.display_name || undefined,
      priority: r.priority,
      isActive: r.is_active === 1,
      storageUsed: r.storage_used || undefined,
      storageTotal: r.storage_total || undefined,
      lastCheckedAt: r.last_checked_at ? new Date(r.last_checked_at).toISOString() : undefined,
    }));
  }

  static async getById(id: string): Promise<DriveAccount | null> {
    const db = await this.getDb();
    const r = await db.getFirstAsync<any>(
      `SELECT * FROM drive_accounts WHERE id = ?`,
      [id]
    );
    if (!r) return null;

    return {
      id: r.id,
      email: r.email,
      displayName: r.display_name || undefined,
      priority: r.priority,
      isActive: r.is_active === 1,
      storageUsed: r.storage_used || undefined,
      storageTotal: r.storage_total || undefined,
      lastCheckedAt: r.last_checked_at ? new Date(r.last_checked_at).toISOString() : undefined,
    };
  }

  static async getByEmail(email: string): Promise<DriveAccount | null> {
    const db = await this.getDb();
    const r = await db.getFirstAsync<any>(
      `SELECT * FROM drive_accounts WHERE email = ?`,
      [email]
    );
    if (!r) return null;

    return {
      id: r.id,
      email: r.email,
      displayName: r.display_name || undefined,
      priority: r.priority,
      isActive: r.is_active === 1,
      storageUsed: r.storage_used || undefined,
      storageTotal: r.storage_total || undefined,
      lastCheckedAt: r.last_checked_at ? new Date(r.last_checked_at).toISOString() : undefined,
    };
  }

  static async addOrUpdate(account: Omit<DriveAccount, 'priority' | 'isActive'>): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();

    await db.withTransactionAsync(async () => {
      // Find existing by email or ID
      const existing = await db.getFirstAsync<any>(
        `SELECT id, priority FROM drive_accounts WHERE email = ? OR id = ?`,
        [account.email, account.id]
      );

      if (existing) {
        await db.runAsync(
          `UPDATE drive_accounts 
           SET display_name = ?, last_checked_at = ? 
           WHERE id = ?`,
          [account.displayName || null, now, existing.id]
        );
      } else {
        // Calculate priority (max + 1)
        const maxPriorityRow = await db.getFirstAsync<{ max_p: number }>(
          `SELECT COALESCE(MAX(priority), -1) as max_p FROM drive_accounts`
        );
        const nextPriority = (maxPriorityRow?.max_p ?? -1) + 1;

        await db.runAsync(
          `INSERT INTO drive_accounts (id, email, display_name, priority, is_active, last_checked_at, created_at) 
           VALUES (?, ?, ?, ?, 1, ?, ?)`,
          [account.id, account.email, account.displayName || null, nextPriority, now, now]
        );
      }
    });
  }

  static async updateQuota(
    id: string,
    storageUsed: number,
    storageTotal: number
  ): Promise<void> {
    const db = await this.getDb();
    const now = Date.now();
    await db.runAsync(
      `UPDATE drive_accounts 
       SET storage_used = ?, storage_total = ?, last_checked_at = ? 
       WHERE id = ?`,
      [storageUsed, storageTotal, now, id]
    );
  }

  static async updatePriority(id: string, priority: number): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      `UPDATE drive_accounts SET priority = ? WHERE id = ?`,
      [priority, id]
    );
  }

  static async setAccountActive(id: string, isActive: boolean): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(
      `UPDATE drive_accounts SET is_active = ? WHERE id = ?`,
      [isActive ? 1 : 0, id]
    );
  }

  static async remove(id: string): Promise<void> {
    const db = await this.getDb();
    await db.runAsync(`DELETE FROM drive_accounts WHERE id = ?`, [id]);
  }
}
