import mysql, { type Pool, type PoolConnection } from 'mysql2/promise'
import { env } from './env.js'

export const pool: Pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  connectionLimit: env.db.connectionLimit,
  waitForConnections: true,
  queueLimit: 0,
  namedPlaceholders: false,
})

/** Executes a callback inside a real MySQL transaction with automatic commit/rollback. */
export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>,
): Promise<T> {
  const conn = await pool.getConnection()
  try {
    await conn.beginTransaction()
    const result = await fn(conn)
    await conn.commit()
    return result
  } catch (err) {
    await conn.rollback()
    throw err
  } finally {
    conn.release()
  }
}

export async function checkDatabaseHealth(): Promise<{ ok: boolean; error?: string }> {
  try {
    await pool.query('SELECT 1')
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to connect to MySQL.',
    }
  }
}
