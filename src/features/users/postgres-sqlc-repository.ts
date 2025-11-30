/**
 * sqlc を使った PostgreSQL リポジトリ実装
 */

import { pool } from '../../shared/postgres'
import type {
  User,
  UserRepository,
  FindUsersParams,
  PaginatedResult,
} from '../../domain/users'

// ===================
// ヘルパー関数
// ===================

interface UserRow {
  id: string
  email: string
  name: string
  status: string
  role: string
  profile: { avatar: string | null; bio: string | null; website: string | null } | null
  created_at: Date
  updated_at: Date
}

function rowToUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    status: row.status as User['status'],
    role: row.role as User['role'],
    profile: row.profile ?? undefined,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  }
}

// ===================
// sqlc リポジトリ実装
// ===================

export class SqlcUserRepository implements UserRepository {
  async findAll(params: FindUsersParams): Promise<PaginatedResult<User>> {
    const client = await pool.connect()
    try {
      const offset = (params.page - 1) * params.limit
      const status = params.status ?? null
      const search = params.search ?? null

      // 総件数を取得
      const countResult = await client.query<{ count: number }>(
        `SELECT COUNT(*)::int as count
         FROM users
         WHERE ($1::user_status IS NULL OR status = $1)
           AND ($2::text IS NULL OR name ILIKE '%' || $2 || '%' OR email ILIKE '%' || $2 || '%')`,
        [status, search]
      )
      const total = countResult.rows[0].count

      // データを取得（ソート順を動的に）
      const orderColumn = params.sort === 'email' ? 'email' : 
                          params.sort === 'name' ? 'name' : 'created_at'
      const orderDir = params.order === 'asc' ? 'ASC' : 'DESC'

      const result = await client.query<UserRow>(
        `SELECT *
         FROM users
         WHERE ($1::user_status IS NULL OR status = $1)
           AND ($2::text IS NULL OR name ILIKE '%' || $2 || '%' OR email ILIKE '%' || $2 || '%')
         ORDER BY ${orderColumn} ${orderDir}
         LIMIT $3 OFFSET $4`,
        [status, search, params.limit, offset]
      )

      const totalPages = Math.ceil(total / params.limit)

      return {
        data: result.rows.map(rowToUser),
        pagination: {
          page: params.page,
          limit: params.limit,
          total,
          totalPages,
          hasNext: params.page < totalPages,
          hasPrev: params.page > 1,
        },
      }
    } finally {
      client.release()
    }
  }

  async findById(id: string): Promise<User | null> {
    const client = await pool.connect()
    try {
      const result = await client.query<UserRow>(
        'SELECT * FROM users WHERE id = $1',
        [id]
      )
      if (result.rows.length === 0) return null
      return rowToUser(result.rows[0])
    } finally {
      client.release()
    }
  }

  async findByEmail(email: string): Promise<User | null> {
    const client = await pool.connect()
    try {
      const result = await client.query<UserRow>(
        'SELECT * FROM users WHERE email = $1',
        [email]
      )
      if (result.rows.length === 0) return null
      return rowToUser(result.rows[0])
    } finally {
      client.release()
    }
  }

  async save(user: User): Promise<void> {
    const client = await pool.connect()
    try {
      await client.query(
        `INSERT INTO users (id, email, name, status, role, profile, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           email = EXCLUDED.email,
           name = EXCLUDED.name,
           status = EXCLUDED.status,
           role = EXCLUDED.role,
           profile = EXCLUDED.profile,
           updated_at = EXCLUDED.updated_at`,
        [
          user.id,
          user.email,
          user.name,
          user.status,
          user.role,
          JSON.stringify(user.profile ?? { avatar: null, bio: null, website: null }),
          user.createdAt,
          user.updatedAt,
        ]
      )
    } finally {
      client.release()
    }
  }

  async delete(id: string): Promise<void> {
    const client = await pool.connect()
    try {
      await client.query('DELETE FROM users WHERE id = $1', [id])
    } finally {
      client.release()
    }
  }
}

// シングルトンインスタンス
export const sqlcUserRepository = new SqlcUserRepository()

