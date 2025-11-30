import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'bun:test'

/**
 * sqlc UserRepository テスト
 * 
 * 実行前に PostgreSQL が起動していることを確認:
 * DATABASE_URL=postgresql://localhost:5432/hono_example_test bun test postgres-sqlc
 */

// DATABASE_URLが設定されていない場合はスキップ
const shouldSkip = !process.env.DATABASE_URL

if (shouldSkip) {
  describe('SqlcUserRepository', () => {
    it.skip('DATABASE_URL not set - skipping PostgreSQL tests', () => {})
  })
} else {
  const { pool } = await import('../../shared/postgres')
  const { SqlcUserRepository } = await import('./postgres-sqlc-repository')
  const { createUser } = await import('../../domain/users')

  const repository = new SqlcUserRepository()

  describe('SqlcUserRepository', () => {
    afterAll(async () => {
      const client = await pool.connect()
      try {
        await client.query('DELETE FROM comments')
        await client.query('DELETE FROM posts')
        await client.query('DELETE FROM users')
      } finally {
        client.release()
      }
    })

    beforeEach(async () => {
      const client = await pool.connect()
      try {
        await client.query('DELETE FROM comments')
        await client.query('DELETE FROM posts')
        await client.query('DELETE FROM users')
      } finally {
        client.release()
      }
    })

    describe('save と findById', () => {
      it('ユーザーを保存して取得できる', async () => {
        const user = createUser({
          email: 'test@example.com',
          name: 'テストユーザー',
        })

        await repository.save(user)
        const found = await repository.findById(user.id)

        expect(found).not.toBeNull()
        expect(found!.id).toBe(user.id)
        expect(found!.email).toBe('test@example.com')
        expect(found!.name).toBe('テストユーザー')
        expect(found!.status).toBe('pending')
        expect(found!.role).toBe('user')
      })

      it('存在しないIDでnullを返す', async () => {
        const found = await repository.findById('00000000-0000-0000-0000-000000000000')
        expect(found).toBeNull()
      })

      it('ユーザーを更新（UPSERT）できる', async () => {
        const user = createUser({
          email: 'original@example.com',
          name: '元の名前',
        })

        await repository.save(user)

        const updatedUser = {
          ...user,
          name: '更新された名前',
          status: 'active' as const,
          updatedAt: new Date().toISOString(),
        }
        await repository.save(updatedUser)

        const found = await repository.findById(user.id)
        expect(found!.name).toBe('更新された名前')
        expect(found!.status).toBe('active')
      })
    })

    describe('findByEmail', () => {
      it('メールアドレスでユーザーを検索できる', async () => {
        const user = createUser({
          email: 'findme@example.com',
          name: '検索対象ユーザー',
        })

        await repository.save(user)
        const found = await repository.findByEmail('findme@example.com')

        expect(found).not.toBeNull()
        expect(found!.email).toBe('findme@example.com')
      })

      it('存在しないメールアドレスでnullを返す', async () => {
        const found = await repository.findByEmail('notfound@example.com')
        expect(found).toBeNull()
      })
    })

    describe('findAll', () => {
      beforeEach(async () => {
        const users = [
          { ...createUser({ email: 'user1@example.com', name: 'ユーザー1' }), status: 'active' as const },
          { ...createUser({ email: 'user2@example.com', name: 'ユーザー2' }), status: 'active' as const },
          { ...createUser({ email: 'user3@example.com', name: 'アクティブ3' }), status: 'inactive' as const },
        ]
        for (const user of users) {
          await repository.save(user)
        }
      })

      it('全件取得できる', async () => {
        const result = await repository.findAll({ 
          page: 1, 
          limit: 10, 
          sort: 'created_at', 
          order: 'desc' 
        })

        expect(result.data.length).toBe(3)
        expect(result.pagination.total).toBe(3)
      })

      it('ページネーションが機能する', async () => {
        const result = await repository.findAll({ 
          page: 1, 
          limit: 2, 
          sort: 'created_at', 
          order: 'desc' 
        })

        expect(result.data.length).toBe(2)
        expect(result.pagination.total).toBe(3)
        expect(result.pagination.totalPages).toBe(2)
        expect(result.pagination.hasNext).toBe(true)
      })

      it('statusでフィルタリングできる', async () => {
        const result = await repository.findAll({ 
          page: 1, 
          limit: 10, 
          sort: 'created_at', 
          order: 'desc',
          status: 'active',
        })

        expect(result.data.length).toBe(2)
        result.data.forEach(user => {
          expect(user.status).toBe('active')
        })
      })

      it('検索クエリでフィルタリングできる', async () => {
        const result = await repository.findAll({ 
          page: 1, 
          limit: 10, 
          sort: 'created_at', 
          order: 'desc',
          search: 'ユーザー',
        })

        expect(result.data.length).toBe(2)
      })

      it('ソートが機能する', async () => {
        const resultAsc = await repository.findAll({ 
          page: 1, 
          limit: 10, 
          sort: 'name', 
          order: 'asc' 
        })

        const resultDesc = await repository.findAll({ 
          page: 1, 
          limit: 10, 
          sort: 'name', 
          order: 'desc' 
        })

        expect(resultAsc.data[0].name).not.toBe(resultDesc.data[0].name)
      })
    })

    describe('delete', () => {
      it('ユーザーを削除できる', async () => {
        const user = createUser({
          email: 'delete@example.com',
          name: '削除されるユーザー',
        })

        await repository.save(user)
        expect(await repository.findById(user.id)).not.toBeNull()

        await repository.delete(user.id)
        expect(await repository.findById(user.id)).toBeNull()
      })
    })
  })
}
