import { OpenAPIHono } from '@hono/zod-openapi'
import { loginRoute } from './routes'

const authApp = new OpenAPIHono()

// ログインエンドポイント
authApp.openapi(loginRoute, async (c) => {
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

export default authApp


