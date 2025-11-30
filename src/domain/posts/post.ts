// ===================
// 値オブジェクト
// ===================

export type PostStatus = 'draft' | 'published' | 'archived'

// ===================
// エンティティ
// ===================

export interface Post {
  id: string
  title: string
  content: string
  authorId: string
  status: PostStatus
  tags: string[]
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

export interface Comment {
  id: string
  postId: string
  authorId: string
  content: string
  createdAt: string
  updatedAt: string
}

// ===================
// ファクトリ
// ===================

export interface CreatePostParams {
  title: string
  content: string
  authorId: string
  status?: PostStatus
  tags?: string[]
}

export function createPost(params: CreatePostParams): Post {
  const now = new Date().toISOString()
  const status = params.status ?? 'draft'
  return {
    id: crypto.randomUUID(),
    title: params.title,
    content: params.content,
    authorId: params.authorId,
    status,
    tags: params.tags ?? [],
    publishedAt: status === 'published' ? now : null,
    createdAt: now,
    updatedAt: now,
  }
}

export interface CreateCommentParams {
  postId: string
  authorId: string
  content: string
}

export function createComment(params: CreateCommentParams): Comment {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    postId: params.postId,
    authorId: params.authorId,
    content: params.content,
    createdAt: now,
    updatedAt: now,
  }
}

// ===================
// 更新ヘルパー
// ===================

export interface UpdatePostParams {
  title: string
  content: string
  status?: PostStatus
  tags?: string[]
}

export function updatePost(post: Post, params: UpdatePostParams): Post {
  const now = new Date().toISOString()
  const newStatus = params.status ?? post.status
  const wasPublished = post.status === 'published'
  const isNowPublished = newStatus === 'published'

  return {
    ...post,
    title: params.title,
    content: params.content,
    status: newStatus,
    tags: params.tags ?? post.tags,
    publishedAt: !wasPublished && isNowPublished ? now : post.publishedAt,
    updatedAt: now,
  }
}

