import { OpenAPIHono, createRoute, z } from '@hono/zod-openapi'

// ===================
// スキーマ定義
// ===================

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

// ===================
// ルート定義
// ===================

const loginRoute = createRoute({
  method: 'post',
  path: '/auth/login',
  tags: ['auth'],
  summary: 'ログイン',
  description: 'メールアドレスとパスワードでログインし、アクセストークンを取得します',
  operationId: 'login',
  request: {
    body: {
      content: {
        'application/json': {
          schema: LoginRequestSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'ログイン成功',
      content: {
        'application/json': {
          schema: LoginResponseSchema,
        },
      },
    },
    400: {
      description: 'リクエストが不正です',
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
    },
    401: {
      description: '認証に失敗しました',
      content: {
        'application/json': {
          schema: ErrorSchema,
        },
      },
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

  // デモ用の簡易認証（実際にはDBで検証）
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
