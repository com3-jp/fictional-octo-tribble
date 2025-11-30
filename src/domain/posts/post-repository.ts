import type { Post, Comment, PostStatus } from './post'

// ===================
// リポジトリインターフェース
// ===================

export interface FindPostsParams {
  page: number
  limit: number
  authorId?: string
  tags?: string[]
  publishedAfter?: string
}

export interface FindCommentsParams {
  page: number
  limit: number
}

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext: boolean
  hasPrev: boolean
}

export interface PaginatedResult<T> {
  data: T[]
  pagination: Pagination
}

export interface PostRepository {
  findAll(params: FindPostsParams): Promise<PaginatedResult<Post>>
  findById(id: string): Promise<Post | null>
  save(post: Post): Promise<void>
  delete(id: string): Promise<void>
  findComments(postId: string, params: FindCommentsParams): Promise<PaginatedResult<Comment>>
  saveComment(comment: Comment): Promise<void>
}

