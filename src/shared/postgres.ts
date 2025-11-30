import { Pool } from 'pg'

// ===================
// PostgreSQL接続設定
// ===================

const connectionString = process.env.DATABASE_URL ?? 'postgresql://localhost:5432/hono_example'

export const pool = new Pool({
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

// 接続テスト用
export async function testConnection(): Promise<boolean> {
  try {
    const client = await pool.connect()
    await client.query('SELECT 1')
    client.release()
    return true
  } catch (error) {
    console.error('PostgreSQL connection failed:', error)
    return false
  }
}

// クリーンアップ用
export async function closePool(): Promise<void> {
  await pool.end()
}

