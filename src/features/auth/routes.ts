import { createRoute } from '@hono/zod-openapi'
import { LoginRequestSchema, LoginResponseSchema } from './schemas'
import { ErrorSchema } from '../../shared/schemas'

export const loginRoute = createRoute({
  method: 'post',
  path: '/login',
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


