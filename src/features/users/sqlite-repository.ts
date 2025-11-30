import { db } from '../../shared/database'
import type {
  User,
  UserProfile,
  UserRepository,
  FindUsersParams,
  PaginatedResult,
} from '../../domain/users'

// ===================
// SQLite用型定義
// ===================

interface UserRow {
  id: string
  email: string
  name: string
  status: string
  role: string
  avatar: string | null
  bio: string | null
  website: string | null
  created_at: string
  updated_at: string
}

// ===================
// ヘルパー関数
// ===================

function rowToUser(row: UserRow): User {
  const profile: UserProfile = {
    avatar: row.avatar,
    bio: row.bio,
    website: row.website,
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    status: row.status as User['status'],
    role: row.role as User['role'],
    profile,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

// ===================
// SQLite リポジトリ実装
// ===================

export class SQLiteUserRepository implements UserRepository {
  async findAll(params: FindUsersParams): Promise<PaginatedResult<User>> {
    const conditions: string[] = []
    const values: (string | number)[] = []

    // フィルタリング条件
    if (params.status) {
      conditions.push('status = ?')
      values.push(params.status)
    }
    if (params.search) {
      conditions.push('(LOWER(name) LIKE ? OR LOWER(email) LIKE ?)')
      const searchPattern = `%${params.search.toLowerCase()}%`
      values.push(searchPattern, searchPattern)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    // 総件数を取得
    const countQuery = `SELECT COUNT(*) as count FROM users ${whereClause}`
    const countResult = db.query(countQuery).get(...values) as { count: number }
    const total = countResult.count

    // ページネーション計算
    const totalPages = Math.ceil(total / params.limit)
    const offset = (params.page - 1) * params.limit

    // ソート
    const sortColumn = params.sort === 'name' ? 'name' : params.sort === 'email' ? 'email' : 'created_at'
    const sortOrder = params.order === 'asc' ? 'ASC' : 'DESC'

    // データ取得
    const dataQuery = `
      SELECT *
      FROM users
      ${whereClause}
      ORDER BY ${sortColumn} ${sortOrder}
      LIMIT ? OFFSET ?
    `
    const rows = db.query(dataQuery).all(...values, params.limit, offset) as UserRow[]

    return {
      data: rows.map(rowToUser),
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages,
        hasNext: params.page < totalPages,
        hasPrev: params.page > 1,
      },
    }
  }

  async findById(id: string): Promise<User | null> {
    const row = db.query('SELECT * FROM users WHERE id = ?').get(id) as UserRow | null
    if (!row) return null
    return rowToUser(row)
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = db.query('SELECT * FROM users WHERE email = ?').get(email) as UserRow | null
    if (!row) return null
    return rowToUser(row)
  }

  async save(user: User): Promise<void> {
    const stmt = db.prepare(`
      INSERT INTO users (id, email, name, status, role, avatar, bio, website, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        email = excluded.email,
        name = excluded.name,
        status = excluded.status,
        role = excluded.role,
        avatar = excluded.avatar,
        bio = excluded.bio,
        website = excluded.website,
        updated_at = excluded.updated_at
    `)
    
    stmt.run(
      user.id,
      user.email,
      user.name,
      user.status,
      user.role,
      user.profile?.avatar ?? null,
      user.profile?.bio ?? null,
      user.profile?.website ?? null,
      user.createdAt,
      user.updatedAt
    )
  }

  async delete(id: string): Promise<void> {
    db.query('DELETE FROM users WHERE id = ?').run(id)
  }
}

// シングルトンインスタンス
export const sqliteUserRepository = new SQLiteUserRepository()

