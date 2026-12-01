import type { QueryResultRow } from 'pg'
import pg from 'pg'

const { Pool } = pg

export interface QueryResult<R extends QueryResultRow = any> {
  rows: R[]
  rowCount: number | null
}

export interface DatabaseClient {
  query<R extends QueryResultRow = any>(text: string, values?: unknown[]): Promise<QueryResult<R>>
}

export interface DatabasePool extends DatabaseClient {
  connect(): Promise<PoolClientWithRelease>
  end(): Promise<void>
}

export interface PoolClientWithRelease extends DatabaseClient {
  release(): void
}

export async function withTransaction<T>(db: DatabasePool, work: (client: DatabaseClient) => Promise<T>): Promise<T> {
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    try {
      const result = await work(client)
      await client.query('COMMIT')
      return result
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    }
  } finally {
    client.release()
  }
}

export function createDatabasePool(connectionString: string): DatabasePool {
  const pool = new Pool({ connectionString })
  return {
    async query<R extends QueryResultRow = any>(text: string, values?: unknown[]): Promise<QueryResult<R>> {
      const res = await pool.query<R>(text, values)
      return { rows: res.rows, rowCount: res.rowCount }
    },
    async connect(): Promise<PoolClientWithRelease> {
      const client = await pool.connect()
      return {
        async query<R extends QueryResultRow = any>(text: string, values?: unknown[]): Promise<QueryResult<R>> {
          const res = await client.query<R>(text, values)
          return { rows: res.rows, rowCount: res.rowCount }
        },
        release() {
          client.release()
        },
      }
    },
    async end(): Promise<void> {
      await pool.end()
    },
  }
}
