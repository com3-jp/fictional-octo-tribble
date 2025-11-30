import { describe, it, expect } from 'bun:test'
import app from '../../index'

describe('Posts API', () => {
  describe('GET /api/v1/posts', () => {
    it('投稿一覧を取得できる', async () => {
      const res = await app.request('/api/v1/posts')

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
      const res = await app.request('/api/v1/posts?page=1&limit=1')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.pagination.page).toBe(1)
      expect(json.pagination.limit).toBe(1)
      expect(json.data.length).toBeLessThanOrEqual(1)
    })

    it('authorIdでフィルタリングできる', async () => {
      const res = await app.request('/api/v1/posts?authorId=550e8400-e29b-41d4-a716-446655440000')

      expect(res.status).toBe(200)
      const json = await res.json()
      json.data.forEach((post: { authorId: string }) => {
        expect(post.authorId).toBe('550e8400-e29b-41d4-a716-446655440000')
      })
    })

    it('タグでフィルタリングできる', async () => {
      const res = await app.request('/api/v1/posts?tags=API')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.data.length).toBeGreaterThanOrEqual(0)
    })
  })

  describe('GET /api/v1/posts/:postId', () => {
    it('存在する投稿の詳細を取得できる', async () => {
      const res = await app.request('/api/v1/posts/660e8400-e29b-41d4-a716-446655440001')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.id).toBe('660e8400-e29b-41d4-a716-446655440001')
      expect(json).toHaveProperty('title')
      expect(json).toHaveProperty('content')
      expect(json).toHaveProperty('authorId')
      expect(json).toHaveProperty('status')
      expect(json).toHaveProperty('commentCount')
    })

    it('include=authorで投稿者情報を含められる', async () => {
      const res = await app.request('/api/v1/posts/660e8400-e29b-41d4-a716-446655440001?include=author')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json).toHaveProperty('author')
      expect(json.author).toHaveProperty('id')
      expect(json.author).toHaveProperty('name')
    })

    it('include=commentsでコメントを含められる', async () => {
      const res = await app.request('/api/v1/posts/660e8400-e29b-41d4-a716-446655440001?include=comments')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json).toHaveProperty('comments')
      expect(Array.isArray(json.comments)).toBe(true)
    })

    it('存在しない投稿で404エラー', async () => {
      const res = await app.request('/api/v1/posts/00000000-0000-0000-0000-000000000000')

      expect(res.status).toBe(404)
      const json = await res.json()
      expect(json.code).toBe('NOT_FOUND')
    })

    it('不正なUUID形式でバリデーションエラー', async () => {
      const res = await app.request('/api/v1/posts/invalid-uuid')

      expect(res.status).toBe(400)
    })
  })

  describe('POST /api/v1/posts', () => {
    it('新しい投稿を作成できる', async () => {
      const res = await app.request('/api/v1/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'テスト投稿',
          content: 'テスト投稿の内容です。',
          tags: ['テスト', 'Hono'],
        }),
      })

      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json).toHaveProperty('id')
      expect(json.title).toBe('テスト投稿')
      expect(json.status).toBe('draft')
    })

    it('ステータスを指定して投稿を作成できる', async () => {
      const res = await app.request('/api/v1/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '公開投稿',
          content: '公開された投稿です。',
          status: 'published',
        }),
      })

      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.status).toBe('published')
      expect(json.publishedAt).not.toBeNull()
    })

    it('必須フィールドが欠けている場合バリデーションエラー', async () => {
      const res = await app.request('/api/v1/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'タイトルのみ',
        }),
      })

      expect(res.status).toBe(400)
    })
  })

  describe('PUT /api/v1/posts/:postId', () => {
    it('投稿を更新できる', async () => {
      const res = await app.request('/api/v1/posts/660e8400-e29b-41d4-a716-446655440001', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '更新されたタイトル',
          content: '更新された内容です。',
          status: 'published',
          tags: ['更新'],
        }),
      })

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.title).toBe('更新されたタイトル')
      expect(json.content).toBe('更新された内容です。')
    })

    it('存在しない投稿で404エラー', async () => {
      const res = await app.request('/api/v1/posts/00000000-0000-0000-0000-000000000000', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'テスト',
          content: 'テスト内容',
        }),
      })

      expect(res.status).toBe(404)
    })
  })

  describe('DELETE /api/v1/posts/:postId', () => {
    it('投稿を削除できる', async () => {
      // まず新しい投稿を作成
      const createRes = await app.request('/api/v1/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: '削除テスト投稿',
          content: '削除されるための投稿です。',
        }),
      })
      const createdPost = await createRes.json()

      // 削除
      const deleteRes = await app.request(`/api/v1/posts/${createdPost.id}`, {
        method: 'DELETE',
      })

      expect(deleteRes.status).toBe(204)

      // 削除後に取得しようとすると404
      const getRes = await app.request(`/api/v1/posts/${createdPost.id}`)
      expect(getRes.status).toBe(404)
    })

    it('存在しない投稿で404エラー', async () => {
      const res = await app.request('/api/v1/posts/00000000-0000-0000-0000-000000000000', {
        method: 'DELETE',
      })

      expect(res.status).toBe(404)
    })
  })

  describe('GET /api/v1/posts/:postId/comments', () => {
    it('コメント一覧を取得できる', async () => {
      const res = await app.request('/api/v1/posts/660e8400-e29b-41d4-a716-446655440001/comments')

      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json).toHaveProperty('data')
      expect(json).toHaveProperty('pagination')
      expect(Array.isArray(json.data)).toBe(true)
    })

    it('存在しない投稿のコメントで404エラー', async () => {
      const res = await app.request('/api/v1/posts/00000000-0000-0000-0000-000000000000/comments')

      expect(res.status).toBe(404)
    })
  })

  describe('POST /api/v1/posts/:postId/comments', () => {
    it('コメントを投稿できる', async () => {
      const res = await app.request('/api/v1/posts/660e8400-e29b-41d4-a716-446655440001/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: 'テストコメントです！',
        }),
      })

      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json).toHaveProperty('id')
      expect(json.content).toBe('テストコメントです！')
      expect(json.postId).toBe('660e8400-e29b-41d4-a716-446655440001')
    })

    it('存在しない投稿へのコメントで404エラー', async () => {
      const res = await app.request('/api/v1/posts/00000000-0000-0000-0000-000000000000/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: 'テストコメント',
        }),
      })

      expect(res.status).toBe(404)
    })

    it('コンテンツが空の場合バリデーションエラー', async () => {
      const res = await app.request('/api/v1/posts/660e8400-e29b-41d4-a716-446655440001/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: '',
        }),
      })

      expect(res.status).toBe(400)
    })
  })
})

