import { db } from '../../shared/database'
import type {
  Post,
  Comment,
  PostRepository,
  FindPostsParams,
  FindCommentsParams,
  PaginatedResult,
} from '../../domain/posts'

// ===================
// SQLite用型定義
// ===================

interface PostRow {
  id: string
  title: string
  content: string
  author_id: string
  status: string
  published_at: string | null
  created_at: string
  updated_at: string
}

interface CommentRow {
  id: string
  post_id: string
  author_id: string
  content: string
  created_at: string
  updated_at: string
}

// ===================
// ヘルパー関数
// ===================

function rowToPost(row: PostRow, tags: string[]): Post {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    authorId: row.author_id,
    status: row.status as Post['status'],
    tags,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function rowToComment(row: CommentRow): Comment {
  return {
    id: row.id,
    postId: row.post_id,
    authorId: row.author_id,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function getTagsForPost(postId: string): string[] {
  const rows = db.query('SELECT tag FROM post_tags WHERE post_id = ?').all(postId) as { tag: string }[]
  return rows.map(r => r.tag)
}

// ===================
// SQLite リポジトリ実装
// ===================

export class SQLitePostRepository implements PostRepository {
  async findAll(params: FindPostsParams): Promise<PaginatedResult<Post>> {
    const conditions: string[] = []
    const values: (string | number)[] = []

    // フィルタリング条件
    if (params.authorId) {
      conditions.push('p.author_id = ?')
      values.push(params.authorId)
    }
    if (params.publishedAfter) {
      conditions.push('p.published_at >= ?')
      values.push(params.publishedAfter)
    }
    if (params.tags && params.tags.length > 0) {
      const placeholders = params.tags.map(() => '?').join(', ')
      conditions.push(`p.id IN (SELECT post_id FROM post_tags WHERE tag IN (${placeholders}))`)
      values.push(...params.tags)
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : ''

    // 総件数を取得
    const countQuery = `SELECT COUNT(DISTINCT p.id) as count FROM posts p ${whereClause}`
    const countResult = db.query(countQuery).get(...values) as { count: number }
    const total = countResult.count

    // ページネーション計算
    const totalPages = Math.ceil(total / params.limit)
    const offset = (params.page - 1) * params.limit

    // データ取得
    const dataQuery = `
      SELECT DISTINCT p.*
      FROM posts p
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `
    const rows = db.query(dataQuery).all(...values, params.limit, offset) as PostRow[]
    
    const posts = rows.map(row => rowToPost(row, getTagsForPost(row.id)))

    return {
      data: posts,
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
    const row = db.query('SELECT * FROM posts WHERE id = ?').get(id) as PostRow | null
    if (!row) return null
    return rowToPost(row, getTagsForPost(id))
  }

  async save(post: Post): Promise<void> {
    // UPSERT を使用
    const stmt = db.prepare(`
      INSERT INTO posts (id, title, content, author_id, status, published_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        content = excluded.content,
        status = excluded.status,
        published_at = excluded.published_at,
        updated_at = excluded.updated_at
    `)
    
    stmt.run(
      post.id,
      post.title,
      post.content,
      post.authorId,
      post.status,
      post.publishedAt,
      post.createdAt,
      post.updatedAt
    )

    // タグを更新
    db.exec(`DELETE FROM post_tags WHERE post_id = '${post.id}'`)
    if (post.tags.length > 0) {
      const tagStmt = db.prepare('INSERT INTO post_tags (post_id, tag) VALUES (?, ?)')
      for (const tag of post.tags) {
        tagStmt.run(post.id, tag)
      }
    }
  }

  async delete(id: string): Promise<void> {
    db.query('DELETE FROM posts WHERE id = ?').run(id)
  }

  async findComments(postId: string, params: FindCommentsParams): Promise<PaginatedResult<Comment>> {
    // 総件数を取得
    const countResult = db.query('SELECT COUNT(*) as count FROM comments WHERE post_id = ?').get(postId) as { count: number }
    const total = countResult.count

    // ページネーション計算
    const totalPages = Math.ceil(total / params.limit)
    const offset = (params.page - 1) * params.limit

    // データ取得
    const rows = db.query(`
      SELECT * FROM comments
      WHERE post_id = ?
      ORDER BY created_at ASC
      LIMIT ? OFFSET ?
    `).all(postId, params.limit, offset) as CommentRow[]

    return {
      data: rows.map(rowToComment),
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
    const stmt = db.prepare(`
      INSERT INTO comments (id, post_id, author_id, content, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        content = excluded.content,
        updated_at = excluded.updated_at
    `)
    
    stmt.run(
      comment.id,
      comment.postId,
      comment.authorId,
      comment.content,
      comment.createdAt,
      comment.updatedAt
    )
  }

  async countComments(postId: string): Promise<number> {
    const result = db.query('SELECT COUNT(*) as count FROM comments WHERE post_id = ?').get(postId) as { count: number }
    return result.count
  }

  async getCommentsByPostId(postId: string): Promise<Comment[]> {
    const rows = db.query(`
      SELECT * FROM comments
      WHERE post_id = ?
      ORDER BY created_at ASC
    `).all(postId) as CommentRow[]

    return rows.map(rowToComment)
  }
}

// シングルトンインスタンス
export const sqlitePostRepository = new SQLitePostRepository()

