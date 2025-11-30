/**
 * Drizzle ORM を使った PostgreSQL リポジトリ実装
 */

import { eq, and, or, ilike, sql, asc, desc } from 'drizzle-orm'
import { db, schema } from '../../shared/drizzle'
import type {
  User,
  UserRepository,
  FindUsersParams,
  PaginatedResult,
} from '../../domain/users'

// ===================
// ヘルパー関数
// ===================

function dbUserToUser(row: typeof schema.users.$inferSelect): User {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    status: row.status as User['status'],
    role: row.role as User['role'],
    profile: row.profile ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

// ===================
// Drizzle リポジトリ実装
// ===================

export class DrizzleUserRepository implements UserRepository {
  async findAll(params: FindUsersParams): Promise<PaginatedResult<User>> {
    const offset = (params.page - 1) * params.limit

    // 条件を構築
    const conditions = []

    if (params.status) {
      conditions.push(eq(schema.users.status, params.status))
    }

    if (params.search) {
      conditions.push(
        or(
          ilike(schema.users.name, `%${params.search}%`),
          ilike(schema.users.email, `%${params.search}%`)
        )
      )
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    // ソート順を決定
    const orderColumn = params.sort === 'email' ? schema.users.email :
                        params.sort === 'name' ? schema.users.name :
                        schema.users.createdAt
    const orderFn = params.order === 'asc' ? asc : desc

    // 総件数を取得
    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.users)
      .where(whereClause)

    const total = countResult[0].count

    // データを取得
    const rows = await db
      .select()
      .from(schema.users)
      .where(whereClause)
      .orderBy(orderFn(orderColumn))
      .limit(params.limit)
      .offset(offset)

    const totalPages = Math.ceil(total / params.limit)

    return {
      data: rows.map(dbUserToUser),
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
    const rows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, id))
      .limit(1)

    if (rows.length === 0) return null
    return dbUserToUser(rows[0])
  }

  async findByEmail(email: string): Promise<User | null> {
    const rows = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .limit(1)

    if (rows.length === 0) return null
    return dbUserToUser(rows[0])
  }

  async save(user: User): Promise<void> {
    await db
      .insert(schema.users)
      .values({
        id: user.id,
        email: user.email,
        name: user.name,
        status: user.status,
        role: user.role,
        profile: user.profile ?? { avatar: null, bio: null, website: null },
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.updatedAt),
      })
      .onConflictDoUpdate({
        target: schema.users.id,
        set: {
          email: user.email,
          name: user.name,
          status: user.status,
          role: user.role,
          profile: user.profile ?? { avatar: null, bio: null, website: null },
          updatedAt: new Date(user.updatedAt),
        },
      })
  }

  async delete(id: string): Promise<void> {
    await db
      .delete(schema.users)
      .where(eq(schema.users.id, id))
  }
}

// シングルトンインスタンス
export const drizzleUserRepository = new DrizzleUserRepository()

