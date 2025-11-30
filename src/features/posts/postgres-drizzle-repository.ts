/**
 * Drizzle ORM を使った PostgreSQL リポジトリ実装
 */

import { eq, and, gte, sql, desc, asc } from 'drizzle-orm'
import { db, schema } from '../../shared/drizzle'
import type {
  Post,
  Comment,
  PostRepository,
  FindPostsParams,
  FindCommentsParams,
  PaginatedResult,
} from '../../domain/posts'

// ===================
// ヘルパー関数
// ===================

function dbPostToPost(row: typeof schema.posts.$inferSelect): Post {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    authorId: row.authorId,
    status: row.status as Post['status'],
    tags: row.tags ?? [],
    publishedAt: row.publishedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function dbCommentToComment(row: typeof schema.comments.$inferSelect): Comment {
  return {
    id: row.id,
    postId: row.postId,
    authorId: row.authorId,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

// ===================
// Drizzle リポジトリ実装
// ===================

export class DrizzlePostRepository implements PostRepository {
  async findAll(params: FindPostsParams): Promise<PaginatedResult<Post>> {
    const offset = (params.page - 1) * params.limit

    // 条件を構築
    const conditions = []

    if (params.authorId) {
      conditions.push(eq(schema.posts.authorId, params.authorId))
    }

    if (params.publishedAfter) {
      conditions.push(gte(schema.posts.publishedAt, new Date(params.publishedAfter)))
    }

    if (params.tags && params.tags.length > 0) {
      // PostgreSQLの配列overlap演算子を使用
      // 配列リテラル形式 {tag1,tag2} に変換
      const arrayLiteral = `{${params.tags.map(t => `"${t}"`).join(',')}}`
      conditions.push(
        sql`${schema.posts.tags} && ${arrayLiteral}::text[]`
      )
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined

    // 総件数を取得
    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.posts)
      .where(whereClause)

    const total = countResult[0].count

    // データを取得
    const rows = await db
      .select()
      .from(schema.posts)
      .where(whereClause)
      .orderBy(desc(schema.posts.createdAt))
      .limit(params.limit)
      .offset(offset)

    const totalPages = Math.ceil(total / params.limit)

    return {
      data: rows.map(dbPostToPost),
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

  async findById(id: string): Promise<Post | null> {
    const rows = await db
      .select()
      .from(schema.posts)
      .where(eq(schema.posts.id, id))
      .limit(1)

    if (rows.length === 0) return null
    return dbPostToPost(rows[0])
  }

  async save(post: Post): Promise<void> {
    await db
      .insert(schema.posts)
      .values({
        id: post.id,
        title: post.title,
        content: post.content,
        authorId: post.authorId,
        status: post.status,
        tags: post.tags,
        publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
        createdAt: new Date(post.createdAt),
        updatedAt: new Date(post.updatedAt),
      })
      .onConflictDoUpdate({
        target: schema.posts.id,
        set: {
          title: post.title,
          content: post.content,
          status: post.status,
          tags: post.tags,
          publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
          updatedAt: new Date(post.updatedAt),
        },
      })
  }

  async delete(id: string): Promise<void> {
    await db
      .delete(schema.posts)
      .where(eq(schema.posts.id, id))
  }

  async findComments(postId: string, params: FindCommentsParams): Promise<PaginatedResult<Comment>> {
    const offset = (params.page - 1) * params.limit

    // 総件数を取得
    const countResult = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(schema.comments)
      .where(eq(schema.comments.postId, postId))

    const total = countResult[0].count

    // データを取得
    const rows = await db
      .select()
      .from(schema.comments)
      .where(eq(schema.comments.postId, postId))
      .orderBy(asc(schema.comments.createdAt))
      .limit(params.limit)
      .offset(offset)

    const totalPages = Math.ceil(total / params.limit)

    return {
      data: rows.map(dbCommentToComment),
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

  async saveComment(comment: Comment): Promise<void> {
    await db
      .insert(schema.comments)
      .values({
        id: comment.id,
        postId: comment.postId,
        authorId: comment.authorId,
        content: comment.content,
        createdAt: new Date(comment.createdAt),
        updatedAt: new Date(comment.updatedAt),
      })
      .onConflictDoUpdate({
        target: schema.comments.id,
        set: {
          content: comment.content,
          updatedAt: new Date(comment.updatedAt),
        },
      })
  }
}

// シングルトンインスタンス
export const drizzlePostRepository = new DrizzlePostRepository()

