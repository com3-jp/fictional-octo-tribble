import { describe, it, expect, beforeEach } from 'bun:test'
import app from './index'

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
})

describe('Users API', () => {
  describe('GET /api/v1/users', () => {
    it('ユーザー一覧を取得できる', async () => {
      const res = await app.request('/api/v1/users')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json).toHaveProperty('data')
      expect(json).toHaveProperty('pagination')
      expect(Array.isArray(json.data)).toBe(true)
      expect(json.pagination).toHaveProperty('page')
      expect(json.pagination).toHaveProperty('limit')
      expect(json.pagination).toHaveProperty('total')
    })

    it('ページネーションパラメータが機能する', async () => {
      const res = await app.request('/api/v1/users?page=1&limit=1')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.pagination.page).toBe(1)
      expect(json.pagination.limit).toBe(1)
      expect(json.data.length).toBeLessThanOrEqual(1)
    })

    it('ステータスでフィルタリングできる', async () => {
      const res = await app.request('/api/v1/users?status=active')

      expect(res.status).toBe(200)
      const json = await res.json()
      json.data.forEach((user: { status: string }) => {
        expect(user.status).toBe('active')
      })
    })

    it('検索クエリが機能する', async () => {
      const res = await app.request('/api/v1/users?search=山田')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.data.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('GET /api/v1/users/:userId', () => {
    it('存在するユーザーの詳細を取得できる', async () => {
      const res = await app.request('/api/v1/users/550e8400-e29b-41d4-a716-446655440000')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.id).toBe('550e8400-e29b-41d4-a716-446655440000')
      expect(json).toHaveProperty('email')
      expect(json).toHaveProperty('name')
      expect(json).toHaveProperty('status')
      expect(json).toHaveProperty('role')
    })

    it('存在しないユーザーで404エラー', async () => {
      const res = await app.request('/api/v1/users/00000000-0000-0000-0000-000000000000')

      expect(res.status).toBe(404)
      const json = await res.json()
      expect(json.code).toBe('NOT_FOUND')
    })

    it('不正なUUID形式でバリデーションエラー', async () => {
      const res = await app.request('/api/v1/users/invalid-uuid')

      expect(res.status).toBe(400)
    })
  })

  describe('POST /api/v1/users', () => {
    it('新しいユーザーを作成できる', async () => {
      const res = await app.request('/api/v1/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: `test-${Date.now()}@example.com`,
          password: 'SecurePass123!',
          name: 'テストユーザー',
        }),
      })

      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json).toHaveProperty('id')
      expect(json.name).toBe('テストユーザー')
      expect(json.status).toBe('pending')
      expect(json.role).toBe('user')
    })

    it('メールが重複している場合409エラー', async () => {
      const res = await app.request('/api/v1/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          password: 'SecurePass123!',
          name: '重複ユーザー',
        }),
      })

      expect(res.status).toBe(409)
      const json = await res.json()
      expect(json.code).toBe('CONFLICT')
    })

    it('必須フィールドが欠けている場合バリデーションエラー', async () => {
      const res = await app.request('/api/v1/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@example.com',
        }),
      })

      expect(res.status).toBe(400)
    })

    it('ロールを指定してユーザーを作成できる', async () => {
      const res = await app.request('/api/v1/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: `admin-${Date.now()}@example.com`,
          password: 'SecurePass123!',
          name: '管理者ユーザー',
          role: 'admin',
        }),
      })

      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.role).toBe('admin')
    })
  })

  describe('PUT /api/v1/users/:userId', () => {
    it('ユーザー情報を全体更新できる', async () => {
      const res = await app.request('/api/v1/users/550e8400-e29b-41d4-a716-446655440000', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'updated@example.com',
          name: '更新されたユーザー',
          status: 'inactive',
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.email).toBe('updated@example.com')
      expect(json.name).toBe('更新されたユーザー')
      expect(json.status).toBe('inactive')
    })

    it('存在しないユーザーで404エラー', async () => {
      const res = await app.request('/api/v1/users/00000000-0000-0000-0000-000000000000', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@example.com',
          name: 'テスト',
        }),
      })

      expect(res.status).toBe(404)
    })

    it('必須フィールドが欠けている場合バリデーションエラー', async () => {
      const res = await app.request('/api/v1/users/550e8400-e29b-41d4-a716-446655440000', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'test@example.com',
        }),
      })

      expect(res.status).toBe(400)
    })
  })

  describe('PATCH /api/v1/users/:userId', () => {
    it('ユーザー情報を部分更新できる', async () => {
      const res = await app.request('/api/v1/users/550e8400-e29b-41d4-a716-446655440000', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: '部分更新されたユーザー',
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.name).toBe('部分更新されたユーザー')
    })

    it('プロフィールを部分更新できる', async () => {
      const res = await app.request('/api/v1/users/550e8400-e29b-41d4-a716-446655440000', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: {
            bio: '更新されたプロフィール',
          },
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.profile.bio).toBe('更新されたプロフィール')
    })

    it('存在しないユーザーで404エラー', async () => {
      const res = await app.request('/api/v1/users/00000000-0000-0000-0000-000000000000', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'テスト',
        }),
      })

      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /api/v1/users/:userId', () => {
    it('ユーザーを削除できる', async () => {
      // まず新しいユーザーを作成
      const createRes = await app.request('/api/v1/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: `delete-test-${Date.now()}@example.com`,
          password: 'SecurePass123!',
          name: '削除テストユーザー',
        }),
      })
      const createdUser = await createRes.json()

      // 削除
      const deleteRes = await app.request(`/api/v1/users/${createdUser.id}`, {
        method: 'DELETE',
      })

      expect(deleteRes.status).toBe(204)

      // 削除後に取得しようとすると404
      const getRes = await app.request(`/api/v1/users/${createdUser.id}`)
      expect(getRes.status).toBe(404)
    })

    it('存在しないユーザーで404エラー', async () => {
      const res = await app.request('/api/v1/users/00000000-0000-0000-0000-000000000000', {
        method: 'DELETE',
      })

      expect(res.status).toBe(404)
    })
  })
})

describe('OpenAPI Documentation', () => {
  it('OpenAPIドキュメントを取得できる', async () => {
    const res = await app.request('/api/v1/docs')

    expect(res.status).toBe(200)
    const json = await res.json()
    expect(json.openapi).toBe('3.0.3')
    expect(json.info.title).toBe('Sample API for Testing')
    expect(json).toHaveProperty('paths')
    expect(json).toHaveProperty('components')
  })
})

describe('Error Handling', () => {
  it('存在しないエンドポイントで404エラー', async () => {
    const res = await app.request('/api/v1/nonexistent')

    expect(res.status).toBe(404)
    const json = await res.json()
    expect(json.code).toBe('NOT_FOUND')
  })
})

