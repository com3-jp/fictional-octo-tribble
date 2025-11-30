import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'bun:test'

/**
 * sqlc PostRepository テスト
 * 
 * 実行前に PostgreSQL が起動していることを確認:
 * DATABASE_URL=postgresql://localhost:5432/hono_example_test bun test postgres-sqlc
 */

// DATABASE_URLが設定されていない場合はスキップ
const shouldSkip = !process.env.DATABASE_URL

if (shouldSkip) {
  describe('SqlcPostRepository', () => {
    it.skip('DATABASE_URL not set - skipping PostgreSQL tests', () => {})
  })
} else {
  const { pool } = await import('../../shared/postgres')
  const { SqlcPostRepository } = await import('./postgres-sqlc-repository')
  const { createPost, createComment } = await import('../../domain/posts')

  const repository = new SqlcPostRepository()
  const TEST_USER_ID = '550e8400-e29b-41d4-a716-446655440000'

  describe('SqlcPostRepository', () => {
    beforeAll(async () => {
      const client = await pool.connect()
      try {
        await client.query(`
          INSERT INTO users (id, email, name, status, role, created_at, updated_at)
          VALUES ($1, 'test@example.com', 'テストユーザー', 'active', 'user', NOW(), NOW())
          ON CONFLICT (id) DO NOTHING
        `, [TEST_USER_ID])
      } finally {
        client.release()
      }
    })

    afterAll(async () => {
      const client = await pool.connect()
      try {
        await client.query('DELETE FROM comments')
        await client.query('DELETE FROM posts')
      } finally {
        client.release()
      }
    })

    beforeEach(async () => {
      const client = await pool.connect()
      try {
        await client.query('DELETE FROM comments')
        await client.query('DELETE FROM posts')
      } finally {
        client.release()
      }
    })

    describe('save と findById', () => {
      it('投稿を保存して取得できる', async () => {
        const post = createPost({
          title: 'テスト投稿',
          content: 'テスト内容',
          authorId: TEST_USER_ID,
          tags: ['test', 'sqlc'],
        })

        await repository.save(post)
        const found = await repository.findById(post.id)

        expect(found).not.toBeNull()
        expect(found!.id).toBe(post.id)
        expect(found!.title).toBe('テスト投稿')
        expect(found!.content).toBe('テスト内容')
        expect(found!.authorId).toBe(TEST_USER_ID)
        expect(found!.tags).toEqual(['test', 'sqlc'])
        expect(found!.status).toBe('draft')
      })

      it('存在しないIDでnullを返す', async () => {
        const found = await repository.findById('00000000-0000-0000-0000-000000000000')
        expect(found).toBeNull()
      })

      it('投稿を更新（UPSERT）できる', async () => {
        const post = createPost({
          title: '元のタイトル',
          content: '元の内容',
          authorId: TEST_USER_ID,
        })

        await repository.save(post)

        const updatedPost = {
          ...post,
          title: '更新されたタイトル',
          content: '更新された内容',
          updatedAt: new Date().toISOString(),
        }
        await repository.save(updatedPost)

        const found = await repository.findById(post.id)
        expect(found!.title).toBe('更新されたタイトル')
        expect(found!.content).toBe('更新された内容')
      })
    })

    describe('findAll', () => {
      beforeEach(async () => {
        const posts = [
          createPost({ title: '投稿1', content: '内容1', authorId: TEST_USER_ID, tags: ['tag1'], status: 'published' }),
          createPost({ title: '投稿2', content: '内容2', authorId: TEST_USER_ID, tags: ['tag2'] }),
          createPost({ title: '投稿3', content: '内容3', authorId: TEST_USER_ID, tags: ['tag1', 'tag3'] }),
        ]
        for (const post of posts) {
          await repository.save(post)
        }
      })

      it('全件取得できる', async () => {
        const result = await repository.findAll({ page: 1, limit: 10 })

        expect(result.data.length).toBe(3)
        expect(result.pagination.total).toBe(3)
        expect(result.pagination.page).toBe(1)
      })

      it('ページネーションが機能する', async () => {
        const result = await repository.findAll({ page: 1, limit: 2 })

        expect(result.data.length).toBe(2)
        expect(result.pagination.total).toBe(3)
        expect(result.pagination.totalPages).toBe(2)
        expect(result.pagination.hasNext).toBe(true)
        expect(result.pagination.hasPrev).toBe(false)
      })

      it('authorIdでフィルタリングできる', async () => {
        const result = await repository.findAll({ 
          page: 1, 
          limit: 10, 
          authorId: TEST_USER_ID 
        })

        expect(result.data.length).toBe(3)
        result.data.forEach(post => {
          expect(post.authorId).toBe(TEST_USER_ID)
        })
      })

      it('tagsでフィルタリングできる', async () => {
        const result = await repository.findAll({ 
          page: 1, 
          limit: 10, 
          tags: ['tag1'] 
        })

        expect(result.data.length).toBe(2)
        result.data.forEach(post => {
          expect(post.tags).toContain('tag1')
        })
      })
    })

    describe('delete', () => {
      it('投稿を削除できる', async () => {
        const post = createPost({
          title: '削除される投稿',
          content: '内容',
          authorId: TEST_USER_ID,
        })

        await repository.save(post)
        expect(await repository.findById(post.id)).not.toBeNull()

        await repository.delete(post.id)
        expect(await repository.findById(post.id)).toBeNull()
      })
    })

    describe('コメント操作', () => {
      let testPostId: string

      beforeEach(async () => {
        const post = createPost({
          title: 'コメントテスト用投稿',
          content: '内容',
          authorId: TEST_USER_ID,
        })
        await repository.save(post)
        testPostId = post.id
      })

      it('コメントを保存して取得できる', async () => {
        const comment = createComment({
          postId: testPostId,
          authorId: TEST_USER_ID,
          content: 'テストコメント',
        })

        await repository.saveComment(comment)
        const result = await repository.findComments(testPostId, { page: 1, limit: 10 })

        expect(result.data.length).toBe(1)
        expect(result.data[0].content).toBe('テストコメント')
        expect(result.data[0].postId).toBe(testPostId)
      })

      it('コメントのページネーションが機能する', async () => {
        for (let i = 0; i < 5; i++) {
          const comment = createComment({
            postId: testPostId,
            authorId: TEST_USER_ID,
            content: `コメント${i + 1}`,
          })
          await repository.saveComment(comment)
        }

        const result = await repository.findComments(testPostId, { page: 1, limit: 2 })

        expect(result.data.length).toBe(2)
        expect(result.pagination.total).toBe(5)
        expect(result.pagination.totalPages).toBe(3)
        expect(result.pagination.hasNext).toBe(true)
      })
    })
  })
}
