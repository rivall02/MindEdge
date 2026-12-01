import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { withTransaction, type DatabasePool } from './db.js'

export async function runMigrations(db: DatabasePool, migrationsDir: string): Promise<string[]> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(64) PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)

  const appliedRes = await db.query<{ version: string }>(
    'SELECT version FROM schema_migrations ORDER BY version ASC;'
  )
  const applied = new Set(appliedRes.rows.map((row) => row.version))

  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort()

  const executed: string[] = []
  for (const file of files) {
    if (!applied.has(file)) {
      const sql = readFileSync(join(migrationsDir, file), 'utf8')
      try {
        await withTransaction(db, async (client) => {
          await client.query(sql)
          await client.query('INSERT INTO schema_migrations (version) VALUES ($1);', [file])
        })
        executed.push(file)
      } catch (err) {
        throw new Error(`Migration ${file} failed: ${(err as Error).message}`)
      }
    }
  }

  return executed
}
