import { describe, it, expect } from 'bun:test'
import app from '../../index'

describe('Auth API', () => {
  describe('POST /api/v1/auth/login', () => {
    it('正しい認証情報でログイン成功', async () => {
      const res = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          password: 'SecurePass123!',
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json).toHaveProperty('accessToken')
      expect(json).toHaveProperty('refreshToken')
      expect(json.tokenType).toBe('Bearer')
      expect(json.expiresIn).toBe(3600)
    })

    it('間違ったパスワードで認証失敗', async () => {
      const res = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          password: 'wrongpassword',
        }),
      })

      expect(res.status).toBe(401)
      const json = await res.json()
      expect(json.code).toBe('UNAUTHORIZED')
    })

    it('不正なメール形式でバリデーションエラー', async () => {
      const res = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'invalid-email',
          password: 'SecurePass123!',
        }),
      })

      expect(res.status).toBe(400)
    })

    it('パスワードが短すぎる場合バリデーションエラー', async () => {
      const res = await app.request('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          password: 'short',
        }),
      })

      expect(res.status).toBe(400)
    })
  })

  describe('POST /api/v1/auth/refresh', () => {
    it('有効なリフレッシュトークンで新しいトークンを取得できる', async () => {
      const res = await app.request('/api/v1/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refreshToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.refresh',
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json).toHaveProperty('accessToken')
      expect(json).toHaveProperty('refreshToken')
      expect(json.tokenType).toBe('Bearer')
      expect(json.expiresIn).toBe(3600)
    })

    it('無効なリフレッシュトークンで401エラー', async () => {
      const res = await app.request('/api/v1/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refreshToken: 'invalid-token',
        }),
      })

      expect(res.status).toBe(401)
      const json = await res.json()
      expect(json.code).toBe('UNAUTHORIZED')
    })

    it('リフレッシュトークンが空の場合バリデーションエラー', async () => {
      const res = await app.request('/api/v1/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })

      expect(res.status).toBe(400)
    })
  })
})


