import { createRoute, z } from '@hono/zod-openapi'
import {
  UserSchema,
  UserListResponseSchema,
  CreateUserRequestSchema,
  UpdateUserRequestSchema,
  PatchUserRequestSchema,
} from './schemas'
import { ErrorSchema } from '../../shared/schemas'

// ユーザー一覧取得
export const getUsersRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['users'],
  summary: 'ユーザー一覧取得',
  description: 'ページネーション、フィルタリング、ソートをサポートしたユーザー一覧を取得します',
  operationId: 'getUsers',
  request: {
    query: z.object({
      page: z.string().optional().openapi({ description: 'ページ番号（1から開始）', example: '1' }),
      limit: z.string().optional().openapi({ description: '1ページあたりの件数', example: '20' }),
      sort: z.string().optional().openapi({ description: 'ソートするフィールド', example: 'createdAt' }),
      order: z.enum(['asc', 'desc']).optional().openapi({ description: 'ソート順序', example: 'desc' }),
      status: z.enum(['active', 'inactive', 'pending']).optional().openapi({ description: 'ステータスでフィルタリング' }),
      search: z.string().min(1).max(100).optional().openapi({ description: '名前またはメールで検索' }),
    }),
  },
  responses: {
    200: {
      description: '成功',
      content: { 'application/json': { schema: UserListResponseSchema } },
    },
    401: {
      description: '認証が必要です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// ユーザー作成
export const createUserRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['users'],
  summary: 'ユーザー作成',
  description: '新しいユーザーを作成します',
  operationId: 'createUser',
  request: {
    body: {
      content: { 'application/json': { schema: CreateUserRequestSchema } },
      required: true,
    },
  },
  responses: {
    201: {
      description: '作成成功',
      content: { 'application/json': { schema: UserSchema } },
    },
    400: {
      description: 'リクエストが不正です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    409: {
      description: 'リソースが競合しています',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// ユーザー詳細取得
export const getUserByIdRoute = createRoute({
  method: 'get',
  path: '/{userId}',
  tags: ['users'],
  summary: 'ユーザー詳細取得',
  description: '指定したIDのユーザー情報を取得します',
  operationId: 'getUserById',
  request: {
    params: z.object({
      userId: z.string().uuid().openapi({ description: 'ユーザーID', example: '550e8400-e29b-41d4-a716-446655440000' }),
    }),
  },
  responses: {
    200: {
      description: '成功',
      content: { 'application/json': { schema: UserSchema } },
    },
    404: {
      description: 'リソースが見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// ユーザー更新（全体）
export const updateUserRoute = createRoute({
  method: 'put',
  path: '/{userId}',
  tags: ['users'],
  summary: 'ユーザー更新（全体）',
  description: '指定したIDのユーザー情報を全て更新します',
  operationId: 'updateUser',
  request: {
    params: z.object({
      userId: z.string().uuid().openapi({ description: 'ユーザーID' }),
    }),
    body: {
      content: { 'application/json': { schema: UpdateUserRequestSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description: '更新成功',
      content: { 'application/json': { schema: UserSchema } },
    },
    400: {
      description: 'リクエストが不正です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    404: {
      description: 'リソースが見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// ユーザー更新（部分）
export const patchUserRoute = createRoute({
  method: 'patch',
  path: '/{userId}',
  tags: ['users'],
  summary: 'ユーザー更新（部分）',
  description: '指定したIDのユーザー情報を部分的に更新します',
  operationId: 'patchUser',
  request: {
    params: z.object({
      userId: z.string().uuid().openapi({ description: 'ユーザーID' }),
    }),
    body: {
      content: { 'application/json': { schema: PatchUserRequestSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description: '更新成功',
      content: { 'application/json': { schema: UserSchema } },
    },
    400: {
      description: 'リクエストが不正です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    404: {
      description: 'リソースが見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// ユーザー削除
export const deleteUserRoute = createRoute({
  method: 'delete',
  path: '/{userId}',
  tags: ['users'],
  summary: 'ユーザー削除',
  description: '指定したIDのユーザーを削除します',
  operationId: 'deleteUser',
  request: {
    params: z.object({
      userId: z.string().uuid().openapi({ description: 'ユーザーID' }),
    }),
  },
  responses: {
    204: {
      description: '削除成功',
    },
    404: {
      description: 'リソースが見つかりません',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})


