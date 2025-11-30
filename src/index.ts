import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'

// ===================
// スキーマ定義
// ===================

// 認証関連
const LoginRequestSchema = z.object({
  email: z.string().email().openapi({
    example: 'user@example.com',
  }),
  password: z.string().min(8).openapi({
    example: 'SecurePass123!',
  }),
}).openapi('LoginRequest')

const LoginResponseSchema = z.object({
  accessToken: z.string().openapi({
    description: 'JWTアクセストークン',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  }),
  refreshToken: z.string().openapi({
    description: 'リフレッシュトークン',
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
  }),
  expiresIn: z.number().openapi({
    description: 'アクセストークンの有効期限（秒）',
    example: 3600,
  }),
  tokenType: z.string().openapi({
    example: 'Bearer',
  }),
}).openapi('LoginResponse')

// エラー関連
const ErrorSchema = z.object({
  code: z.string().openapi({
    description: 'エラーコード',
    example: 'BAD_REQUEST',
  }),
  message: z.string().openapi({
    description: 'エラーメッセージ',
    example: 'リクエストの形式が正しくありません',
  }),
  details: z.array(z.object({
    field: z.string().optional().openapi({
      description: 'エラーが発生したフィールド名',
      example: 'email',
    }),
    message: z.string().optional().openapi({
      description: 'フィールド固有のエラーメッセージ',
      example: 'メールアドレスの形式が正しくありません',
    }),
    code: z.string().optional().openapi({
      description: 'フィールド固有のエラーコード',
      example: 'INVALID_FORMAT',
    }),
  })).optional().openapi({
    description: '詳細なエラー情報',
  }),
}).openapi('Error')

// ユーザー関連
const UserProfileSchema = z.object({
  avatar: z.string().url().nullable().optional().openapi({
    example: 'https://example.com/avatars/user1.jpg',
  }),
  bio: z.string().max(500).nullable().optional().openapi({
    example: 'ソフトウェアエンジニアです',
  }),
  website: z.string().url().nullable().optional().openapi({
    example: 'https://example.com',
  }),
}).openapi('UserProfile')

const UserSchema = z.object({
  id: z.string().uuid().openapi({
    example: '550e8400-e29b-41d4-a716-446655440000',
  }),
  email: z.string().email().openapi({
    example: 'user@example.com',
  }),
  name: z.string().openapi({
    example: '山田太郎',
  }),
  status: z.enum(['active', 'inactive', 'pending']).openapi({
    example: 'active',
  }),
  role: z.enum(['admin', 'user', 'guest']).openapi({
    example: 'user',
  }),
  profile: UserProfileSchema.optional(),
  createdAt: z.string().datetime().openapi({
    example: '2024-01-15T09:30:00Z',
  }),
  updatedAt: z.string().datetime().openapi({
    example: '2024-01-20T14:45:00Z',
  }),
}).openapi('User')

const PaginationSchema = z.object({
  page: z.number().openapi({ description: '現在のページ番号', example: 1 }),
  limit: z.number().openapi({ description: '1ページあたりの件数', example: 20 }),
  total: z.number().openapi({ description: '総件数', example: 150 }),
  totalPages: z.number().openapi({ description: '総ページ数', example: 8 }),
  hasNext: z.boolean().openapi({ description: '次のページが存在するか', example: true }),
  hasPrev: z.boolean().openapi({ description: '前のページが存在するか', example: false }),
}).openapi('Pagination')

const UserListResponseSchema = z.object({
  data: z.array(UserSchema),
  pagination: PaginationSchema,
}).openapi('UserListResponse')

const CreateUserRequestSchema = z.object({
  email: z.string().email().openapi({ example: 'newuser@example.com' }),
  password: z.string().min(8).max(128).openapi({ example: 'SecurePass123!' }),
  name: z.string().min(1).max(100).openapi({ example: '新規ユーザー' }),
  role: z.enum(['admin', 'user', 'guest']).default('user').optional(),
}).openapi('CreateUserRequest')

const UpdateUserRequestSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
  status: z.enum(['active', 'inactive', 'pending']).optional(),
  profile: UserProfileSchema.optional(),
}).openapi('UpdateUserRequest')

const PatchUserRequestSchema = z.object({
  email: z.string().email().optional(),
  name: z.string().min(1).max(100).optional(),
  status: z.enum(['active', 'inactive', 'pending']).optional(),
  profile: UserProfileSchema.optional(),
}).openapi('PatchUserRequest')

// ===================
// デモ用データストア
// ===================

type User = z.infer<typeof UserSchema>

const users: Map<string, User> = new Map([
  ['550e8400-e29b-41d4-a716-446655440000', {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'user@example.com',
    name: '山田太郎',
    status: 'active',
    role: 'user',
    profile: { avatar: null, bio: 'ソフトウェアエンジニアです', website: 'https://example.com' },
    createdAt: '2024-01-15T09:30:00Z',
    updatedAt: '2024-01-20T14:45:00Z',
  }],
  ['550e8400-e29b-41d4-a716-446655440001', {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'admin@example.com',
    name: '管理者',
    status: 'active',
    role: 'admin',
    profile: { avatar: null, bio: 'システム管理者', website: null },
    createdAt: '2024-01-10T08:00:00Z',
    updatedAt: '2024-01-10T08:00:00Z',
  }],
])

// ===================
// ルート定義
// ===================

// 認証ルート
const loginRoute = createRoute({
  method: 'post',
  path: '/auth/login',
  tags: ['auth'],
  summary: 'ログイン',
  description: 'メールアドレスとパスワードでログインし、アクセストークンを取得します',
  operationId: 'login',
  request: {
    body: {
      content: { 'application/json': { schema: LoginRequestSchema } },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'ログイン成功',
      content: { 'application/json': { schema: LoginResponseSchema } },
    },
    400: {
      description: 'リクエストが不正です',
      content: { 'application/json': { schema: ErrorSchema } },
    },
    401: {
      description: '認証に失敗しました',
      content: { 'application/json': { schema: ErrorSchema } },
    },
  },
})

// ユーザールート
const getUsersRoute = createRoute({
  method: 'get',
  path: '/users',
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

const createUserRoute = createRoute({
  method: 'post',
  path: '/users',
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

const getUserByIdRoute = createRoute({
  method: 'get',
  path: '/users/{userId}',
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

const updateUserRoute = createRoute({
  method: 'put',
  path: '/users/{userId}',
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

const patchUserRoute = createRoute({
  method: 'patch',
  path: '/users/{userId}',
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

const deleteUserRoute = createRoute({
  method: 'delete',
  path: '/users/{userId}',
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

// ===================
// アプリケーション
// ===================

const app = new OpenAPIHono()
  .basePath('/api/v1')

// ログインエンドポイント
app.openapi(loginRoute, async (c) => {
  const { email, password } = c.req.valid('json')

  if (email === 'user@example.com' && password === 'SecurePass123!') {
    return c.json({
      accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.access',
      refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.refresh',
      expiresIn: 3600,
      tokenType: 'Bearer',
    }, 200)
  }

  return c.json({
    code: 'UNAUTHORIZED',
    message: 'メールアドレスまたはパスワードが正しくありません',
  }, 401)
})

// ユーザー一覧取得
app.openapi(getUsersRoute, async (c) => {
  const { page = '1', limit = '20', status, search, sort = 'createdAt', order = 'desc' } = c.req.valid('query')

  let filteredUsers = Array.from(users.values())

  // フィルタリング
  if (status) {
    filteredUsers = filteredUsers.filter(u => u.status === status)
  }
  if (search) {
    const searchLower = search.toLowerCase()
    filteredUsers = filteredUsers.filter(u =>
      u.name.toLowerCase().includes(searchLower) ||
      u.email.toLowerCase().includes(searchLower)
    )
  }

  // ソート
  filteredUsers.sort((a, b) => {
    const aVal = a[sort as keyof User] ?? ''
    const bVal = b[sort as keyof User] ?? ''
    if (order === 'asc') {
      return aVal < bVal ? -1 : aVal > bVal ? 1 : 0
    }
    return aVal > bVal ? -1 : aVal < bVal ? 1 : 0
  })

  // ページネーション
  const pageNum = parseInt(page, 10)
  const limitNum = parseInt(limit, 10)
  const total = filteredUsers.length
  const totalPages = Math.ceil(total / limitNum)
  const start = (pageNum - 1) * limitNum
  const paginatedUsers = filteredUsers.slice(start, start + limitNum)

  return c.json({
    data: paginatedUsers,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1,
    },
  }, 200)
})

// ユーザー作成
app.openapi(createUserRoute, async (c) => {
  const body = c.req.valid('json')

  // メール重複チェック
  const existingUser = Array.from(users.values()).find(u => u.email === body.email)
  if (existingUser) {
    return c.json({
      code: 'CONFLICT',
      message: 'このメールアドレスは既に使用されています',
    }, 409)
  }

  const now = new Date().toISOString()
  const newUser: User = {
    id: crypto.randomUUID(),
    email: body.email,
    name: body.name,
    status: 'pending',
    role: body.role ?? 'user',
    profile: { avatar: null, bio: null, website: null },
    createdAt: now,
    updatedAt: now,
  }

  users.set(newUser.id, newUser)
  return c.json(newUser, 201)
})

// ユーザー詳細取得
app.openapi(getUserByIdRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  return c.json(user, 200)
})

// ユーザー更新（全体）
app.openapi(updateUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const body = c.req.valid('json')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  const updatedUser: User = {
    ...user,
    email: body.email,
    name: body.name,
    status: body.status ?? user.status,
    profile: body.profile ?? user.profile,
    updatedAt: new Date().toISOString(),
  }

  users.set(userId, updatedUser)
  return c.json(updatedUser, 200)
})

// ユーザー更新（部分）
app.openapi(patchUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const body = c.req.valid('json')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  const updatedUser: User = {
    ...user,
    ...(body.email && { email: body.email }),
    ...(body.name && { name: body.name }),
    ...(body.status && { status: body.status }),
    ...(body.profile && { profile: { ...user.profile, ...body.profile } }),
    updatedAt: new Date().toISOString(),
  }

  users.set(userId, updatedUser)
  return c.json(updatedUser, 200)
})

// ユーザー削除
app.openapi(deleteUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  users.delete(userId)
  return c.body(null, 204)
})

// OpenAPIドキュメント生成
app.doc('/docs', {
  openapi: '3.0.3',
  info: {
    title: 'Sample API for Testing',
    description: 'WebAPI テスト実装のためのサンプル API 定義',
    version: '1.0.0',
  },
  servers: [
    { url: 'http://localhost:3000/api/v1', description: 'Development server' },
  ],
})

// エラーハンドリング
app.notFound((c) => {
  return c.json({ code: 'NOT_FOUND', message: '指定されたリソースが見つかりません' }, 404)
})

app.onError((err, c) => {
  console.error(err)
  return c.json({ code: 'INTERNAL_SERVER_ERROR', message: 'サーバーで予期せぬエラーが発生しました' }, 500)
})

export default app
