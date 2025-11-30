import { createRoute, z } from '@hono/zod-openapi'
import {
  PostSchema,
  PostDetailSchema,
  PostListResponseSchema,
  CommentSchema,
  CommentListResponseSchema,
  CreatePostRequestSchema,
  UpdatePostRequestSchema,
  CreateCommentRequestSchema,
} from './schemas'
import { ErrorSchema } from '../../shared/schemas'

// 投稿一覧取得
export const getPostsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['posts'],
  summary: '投稿一覧取得',
  description: '投稿一覧を取得します',
  operationId: 'getPosts',
  request: {
    query: z.object({
      page: z.string().optional().openapi({ description: 'ページ番号（1から開始）', example: '1' }),
      limit: z.string().optional().openapi({ description: '1ページあたりの件数', example: '20' }),
      authorId: z.string().uuid().optional().openapi({ description: '投稿者IDでフィルタリング' }),
      tags: z.string().optional().openapi({ description: 'タグでフィルタリング（カンマ区切り）' }),
      publishedAfter: z.string().datetime().optional().openapi({ description: '指定日時以降に公開された投稿' }),
    }),
  },
  responses: {
    200: {
      description: '成功',
      content: { 'application/json': { schema: PostListResponseSchema } },
    },
  },
})

// 投稿作成
export const createPostRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['posts'],
  summary: '投稿作成',
  description: '新しい投稿を作成します',
  operationId: 'createPost',
  request: {
    body: {
      content: { 'application/json': { schema: CreatePostRequestSchema } },
      required: true,
    },
  },
  responses: {
    201: {
      description: '作成成功',
      content: { 'application/json': { schema: PostSchema } },
    },
    400: {
      description: 'リクエストが不正です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    401: {
      description: '認証が必要です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// 投稿詳細取得
export const getPostByIdRoute = createRoute({
  method: 'get',
  path: '/{postId}',
  tags: ['posts'],
  summary: '投稿詳細取得',
  description: '指定したIDの投稿を取得します',
  operationId: 'getPostById',
  request: {
    params: z.object({
      postId: z.string().uuid().openapi({ description: '投稿ID', example: '660e8400-e29b-41d4-a716-446655440001' }),
    }),
    query: z.object({
      include: z.string().optional().openapi({ description: '関連データを含める（author,comments）' }),
    }),
  },
  responses: {
    200: {
      description: '成功',
      content: { 'application/json': { schema: PostDetailSchema } },
    },
    404: {
      description: 'リソースが見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// 投稿更新
export const updatePostRoute = createRoute({
  method: 'put',
  path: '/{postId}',
  tags: ['posts'],
  summary: '投稿更新',
  description: '指定したIDの投稿を更新します',
  operationId: 'updatePost',
  request: {
    params: z.object({
      postId: z.string().uuid().openapi({ description: '投稿ID' }),
    }),
    body: {
      content: { 'application/json': { schema: UpdatePostRequestSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description: '更新成功',
      content: { 'application/json': { schema: PostSchema } },
    },
    400: {
      description: 'リクエストが不正です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    401: {
      description: '認証が必要です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    403: {
      description: 'アクセス権限がありません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    404: {
      description: 'リソースが見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// 投稿削除
export const deletePostRoute = createRoute({
  method: 'delete',
  path: '/{postId}',
  tags: ['posts'],
  summary: '投稿削除',
  description: '指定したIDの投稿を削除します',
  operationId: 'deletePost',
  request: {
    params: z.object({
      postId: z.string().uuid().openapi({ description: '投稿ID' }),
    }),
  },
  responses: {
    204: {
      description: '削除成功',
    },
    401: {
      description: '認証が必要です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    403: {
      description: 'アクセス権限がありません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    404: {
      description: 'リソースが見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// コメント一覧取得
export const getPostCommentsRoute = createRoute({
  method: 'get',
  path: '/{postId}/comments',
  tags: ['posts'],
  summary: 'コメント一覧取得',
  description: '指定した投稿のコメント一覧を取得します',
  operationId: 'getPostComments',
  request: {
    params: z.object({
      postId: z.string().uuid().openapi({ description: '投稿ID' }),
    }),
    query: z.object({
      page: z.string().optional().openapi({ description: 'ページ番号（1から開始）', example: '1' }),
      limit: z.string().optional().openapi({ description: '1ページあたりの件数', example: '20' }),
    }),
  },
  responses: {
    200: {
      description: '成功',
      content: { 'application/json': { schema: CommentListResponseSchema } },
    },
    404: {
      description: '投稿が見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// コメント投稿
export const createCommentRoute = createRoute({
  method: 'post',
  path: '/{postId}/comments',
  tags: ['posts'],
  summary: 'コメント投稿',
  description: '指定した投稿にコメントを追加します',
  operationId: 'createComment',
  request: {
    params: z.object({
      postId: z.string().uuid().openapi({ description: '投稿ID' }),
    }),
    body: {
      content: { 'application/json': { schema: CreateCommentRequestSchema } },
      required: true,
    },
  },
  responses: {
    201: {
      description: '作成成功',
      content: { 'application/json': { schema: CommentSchema } },
    },
    400: {
      description: 'リクエストが不正です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    401: {
      description: '認証が必要です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    404: {
      description: '投稿が見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

