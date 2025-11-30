import type {
  Post,
  Comment,
  PostRepository,
  FindPostsParams,
  FindCommentsParams,
  PaginatedResult,
} from '../../domain/posts'

// ===================
// インメモリデータストア
// ===================

const posts: Map<string, Post> = new Map([
  ['660e8400-e29b-41d4-a716-446655440001', {
    id: '660e8400-e29b-41d4-a716-446655440001',
    title: 'OpenAPIの使い方',
    content: 'OpenAPIは、REST APIを記述するための標準仕様です。この記事ではその基本的な使い方を解説します。',
    authorId: '550e8400-e29b-41d4-a716-446655440000',
    status: 'published',
    tags: ['API', 'OpenAPI', 'REST'],
    publishedAt: '2024-01-15T10:00:00Z',
    createdAt: '2024-01-14T09:00:00Z',
    updatedAt: '2024-01-15T10:00:00Z',
  }],
  ['660e8400-e29b-41d4-a716-446655440002', {
    id: '660e8400-e29b-41d4-a716-446655440002',
    title: 'Honoフレームワーク入門',
    content: 'Honoは軽量で高速なWebフレームワークです。この記事では導入方法を説明します。',
    authorId: '550e8400-e29b-41d4-a716-446655440000',
    status: 'published',
    tags: ['Hono', 'TypeScript', 'Web'],
    publishedAt: '2024-01-20T14:00:00Z',
    createdAt: '2024-01-19T11:00:00Z',
    updatedAt: '2024-01-20T14:00:00Z',
  }],
  ['660e8400-e29b-41d4-a716-446655440003', {
    id: '660e8400-e29b-41d4-a716-446655440003',
    title: '下書き記事',
    content: 'これは下書きの記事です。',
    authorId: '550e8400-e29b-41d4-a716-446655440001',
    status: 'draft',
    tags: [],
    publishedAt: null,
    createdAt: '2024-01-25T08:00:00Z',
    updatedAt: '2024-01-25T08:00:00Z',
  }],
])

const comments: Map<string, Comment> = new Map([
  ['770e8400-e29b-41d4-a716-446655440001', {
    id: '770e8400-e29b-41d4-a716-446655440001',
    postId: '660e8400-e29b-41d4-a716-446655440001',
    authorId: '550e8400-e29b-41d4-a716-446655440001',
    content: 'とても参考になりました！',
    createdAt: '2024-01-16T10:00:00Z',
    updatedAt: '2024-01-16T10:00:00Z',
  }],
  ['770e8400-e29b-41d4-a716-446655440002', {
    id: '770e8400-e29b-41d4-a716-446655440002',
    postId: '660e8400-e29b-41d4-a716-446655440001',
    authorId: '550e8400-e29b-41d4-a716-446655440000',
    content: 'ありがとうございます！',
    createdAt: '2024-01-16T11:00:00Z',
    updatedAt: '2024-01-16T11:00:00Z',
  }],
])

// ===================
// リポジトリ実装
// ===================

export class InMemoryPostRepository implements PostRepository {
  async findAll(params: FindPostsParams): Promise<PaginatedResult<Post>> {
    let filteredPosts = Array.from(posts.values())

    // フィルタリング
    if (params.authorId) {
      filteredPosts = filteredPosts.filter(p => p.authorId === params.authorId)
    }
    if (params.tags && params.tags.length > 0) {
      filteredPosts = filteredPosts.filter(p =>
        params.tags!.some(tag => p.tags.includes(tag))
      )
    }
    if (params.publishedAfter) {
      const afterDate = new Date(params.publishedAfter)
      filteredPosts = filteredPosts.filter(p =>
        p.publishedAt && new Date(p.publishedAt) >= afterDate
      )
    }

    // 作成日時降順でソート
    filteredPosts.sort((a, b) => b.createdAt.localeCompare(a.createdAt))

    // ページネーション
    const total = filteredPosts.length
    const totalPages = Math.ceil(total / params.limit)
    const start = (params.page - 1) * params.limit
    const paginatedPosts = filteredPosts.slice(start, start + params.limit)

    return {
      data: paginatedPosts,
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
    return posts.get(id) ?? null
  }

  async save(post: Post): Promise<void> {
    posts.set(post.id, post)
  }

  async delete(id: string): Promise<void> {
    posts.delete(id)
    // 関連コメントも削除
    for (const [commentId, comment] of comments) {
      if (comment.postId === id) {
        comments.delete(commentId)
      }
    }
  }

  async findComments(postId: string, params: FindCommentsParams): Promise<PaginatedResult<Comment>> {
    let postComments = Array.from(comments.values()).filter(c => c.postId === postId)

    // 作成日時昇順でソート
    postComments.sort((a, b) => a.createdAt.localeCompare(b.createdAt))

    // ページネーション
    const total = postComments.length
    const totalPages = Math.ceil(total / params.limit)
    const start = (params.page - 1) * params.limit
    const paginatedComments = postComments.slice(start, start + params.limit)

    return {
      data: paginatedComments,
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
    comments.set(comment.id, comment)
  }

  async countComments(postId: string): Promise<number> {
    return Array.from(comments.values()).filter(c => c.postId === postId).length
  }

  async getCommentsByPostId(postId: string): Promise<Comment[]> {
    return Array.from(comments.values())
      .filter(c => c.postId === postId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }
}

// シングルトンインスタンス
export const inMemoryPostRepository = new InMemoryPostRepository()

// デフォルトリポジトリのエクスポート（後方互換性のため）
export { inMemoryPostRepository as postRepository }

