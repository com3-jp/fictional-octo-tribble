/**
 * sqlc を使った PostgreSQL リポジトリ実装
 * 
 * 注意: このファイルは sqlc で生成されたコードを使用します。
 * 生成コマンド: cd db/sqlc && sqlc generate
 * 
 * 生成されるファイル: src/generated/sqlc/
 */

import { pool } from '../../shared/postgres'
import type {
  Post,
  Comment,
  PostRepository,
  FindPostsParams,
  FindCommentsParams,
  PaginatedResult,
} from '../../domain/posts'

// sqlc で生成されるクエリ関数をインポート
// import * as queries from '../../generated/sqlc/queries_sql'

// ===================
// ヘルパー関数
// ===================

interface PostRow {
  id: string
  title: string
  content: string
  author_id: string
  status: string
  tags: string[] | null
  published_at: Date | null
  created_at: Date
  updated_at: Date
}

interface CommentRow {
  id: string
  post_id: string
  author_id: string
  content: string
  created_at: Date
  updated_at: Date
}

function rowToPost(row: PostRow): Post {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    authorId: row.author_id,
    status: row.status as Post['status'],
    tags: row.tags ?? [],
    publishedAt: row.published_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  }
}

function rowToComment(row: CommentRow): Comment {
  return {
    id: row.id,
    postId: row.post_id,
    authorId: row.author_id,
    content: row.content,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  }
}

// ===================
// sqlc リポジトリ実装
// ===================

export class SqlcPostRepository implements PostRepository {
  async findAll(params: FindPostsParams): Promise<PaginatedResult<Post>> {
    const client = await pool.connect()
    try {
      const offset = (params.page - 1) * params.limit
      const authorId = params.authorId ?? null
      const publishedAfter = params.publishedAfter ?? null

      let rows: PostRow[]
      let total: number

      if (params.tags && params.tags.length > 0) {
        // タグフィルタありの場合
        const countResult = await client.query<{ count: number }>(
          `SELECT COUNT(DISTINCT p.id)::int as count
           FROM posts p
           JOIN unnest($1::text[]) AS t(tag) ON t.tag = ANY(p.tags)
           WHERE ($2::uuid IS NULL OR p.author_id = $2)
             AND ($3::timestamptz IS NULL OR p.published_at >= $3)`,
          [params.tags, authorId, publishedAfter]
        )
        total = countResult.rows[0].count

        const result = await client.query<PostRow>(
          `SELECT DISTINCT p.*
           FROM posts p
           JOIN unnest($1::text[]) AS t(tag) ON t.tag = ANY(p.tags)
           WHERE ($2::uuid IS NULL OR p.author_id = $2)
             AND ($3::timestamptz IS NULL OR p.published_at >= $3)
           ORDER BY p.created_at DESC
           LIMIT $4 OFFSET $5`,
          [params.tags, authorId, publishedAfter, params.limit, offset]
        )
        rows = result.rows
      } else {
        // タグフィルタなしの場合
        const countResult = await client.query<{ count: number }>(
          `SELECT COUNT(*)::int as count
           FROM posts
           WHERE ($1::uuid IS NULL OR author_id = $1)
             AND ($2::timestamptz IS NULL OR published_at >= $2)`,
          [authorId, publishedAfter]
        )
        total = countResult.rows[0].count

        const result = await client.query<PostRow>(
          `SELECT *
           FROM posts
           WHERE ($1::uuid IS NULL OR author_id = $1)
             AND ($2::timestamptz IS NULL OR published_at >= $2)
           ORDER BY created_at DESC
           LIMIT $3 OFFSET $4`,
          [authorId, publishedAfter, params.limit, offset]
        )
        rows = result.rows
      }

      const totalPages = Math.ceil(total / params.limit)

      return {
        data: rows.map(rowToPost),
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

  async findById(id: string): Promise<Post | null> {
    const client = await pool.connect()
    try {
      const result = await client.query<PostRow>(
        'SELECT * FROM posts WHERE id = $1',
        [id]
      )
      if (result.rows.length === 0) return null
      return rowToPost(result.rows[0])
    } finally {
      client.release()
    }
  }

  async save(post: Post): Promise<void> {
    const client = await pool.connect()
    try {
      await client.query(
        `INSERT INTO posts (id, title, content, author_id, status, tags, published_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO UPDATE SET
           title = EXCLUDED.title,
           content = EXCLUDED.content,
           status = EXCLUDED.status,
           tags = EXCLUDED.tags,
           published_at = EXCLUDED.published_at,
           updated_at = EXCLUDED.updated_at`,
        [
          post.id,
          post.title,
          post.content,
          post.authorId,
          post.status,
          post.tags,
          post.publishedAt,
          post.createdAt,
          post.updatedAt,
        ]
      )
    } finally {
      client.release()
    }
  }

  async delete(id: string): Promise<void> {
    const client = await pool.connect()
    try {
      await client.query('DELETE FROM posts WHERE id = $1', [id])
    } finally {
      client.release()
    }
  }

  async findComments(postId: string, params: FindCommentsParams): Promise<PaginatedResult<Comment>> {
    const client = await pool.connect()
    try {
      const offset = (params.page - 1) * params.limit

      const countResult = await client.query<{ count: number }>(
        'SELECT COUNT(*)::int as count FROM comments WHERE post_id = $1',
        [postId]
      )
      const total = countResult.rows[0].count

      const result = await client.query<CommentRow>(
        `SELECT * FROM comments
         WHERE post_id = $1
         ORDER BY created_at ASC
         LIMIT $2 OFFSET $3`,
        [postId, params.limit, offset]
      )

      const totalPages = Math.ceil(total / params.limit)

      return {
        data: result.rows.map(rowToComment),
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

  async saveComment(comment: Comment): Promise<void> {
    const client = await pool.connect()
    try {
      await client.query(
        `INSERT INTO comments (id, post_id, author_id, content, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (id) DO UPDATE SET
           content = EXCLUDED.content,
           updated_at = EXCLUDED.updated_at`,
        [
          comment.id,
          comment.postId,
          comment.authorId,
          comment.content,
          comment.createdAt,
          comment.updatedAt,
        ]
      )
    } finally {
      client.release()
    }
  }
}

// シングルトンインスタンス
export const sqlcPostRepository = new SqlcPostRepository()

