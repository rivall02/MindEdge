import type { NotificationChannel, NotificationPreferenceStore } from '../notification-preferences.js'
import type { DatabasePool } from './db.js'

export class PostgresNotificationPreferenceStore implements NotificationPreferenceStore {
  constructor(readonly db: DatabasePool) {}

  async get(accountId: string): Promise<NotificationChannel | null> {
    const result = await this.db.query<{ channel: NotificationChannel }>(
      'SELECT channel FROM notification_preferences WHERE account_id = $1', [accountId])
    return result.rows[0]?.channel ?? null
  }

  async set(accountId: string, channel: NotificationChannel | null): Promise<void> {
    if (channel === null) {
      await this.db.query('DELETE FROM notification_preferences WHERE account_id = $1', [accountId])
      return
    }
    await this.db.query(
      `INSERT INTO notification_preferences (account_id, channel, updated_at)
       VALUES ($1, $2, NOW()) ON CONFLICT (account_id)
       DO UPDATE SET channel = EXCLUDED.channel, updated_at = NOW()`, [accountId, channel])
  }
}
