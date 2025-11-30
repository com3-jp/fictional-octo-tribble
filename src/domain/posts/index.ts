// エンティティ・値オブジェクト
export type {
  Post,
  Comment,
  PostStatus,
  CreatePostParams,
  CreateCommentParams,
  UpdatePostParams,
} from './post'

export { createPost, createComment, updatePost } from './post'

// リポジトリ
export type {
  PostRepository,
  FindPostsParams,
  FindCommentsParams,
  PaginatedResult,
  Pagination,
} from './post-repository'

