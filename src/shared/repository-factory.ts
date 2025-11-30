/**
 * リポジトリファクトリ
 * 
 * 環境変数 ORM_TYPE でリポジトリ実装を切り替え
 * - 'sqlc': sqlc (PostgreSQL)
 * - 'drizzle': Drizzle ORM (PostgreSQL)
 * - 'sqlite': SQLite (Bun SQLite)
 * - 'memory': インメモリ（デフォルト）
 */

import type { PostRepository } from '../domain/posts'
import type { UserRepository } from '../domain/users'

type OrmType = 'sqlc' | 'drizzle' | 'sqlite' | 'memory'

const ormType = (process.env.ORM_TYPE ?? 'memory') as OrmType

// 遅延ロードでリポジトリを取得
export async function getPostRepository(): Promise<PostRepository> {
  switch (ormType) {
    case 'sqlc': {
      const { sqlcPostRepository } = await import('../features/posts/postgres-sqlc-repository')
      return sqlcPostRepository
    }
    case 'drizzle': {
      const { drizzlePostRepository } = await import('../features/posts/postgres-drizzle-repository')
      return drizzlePostRepository
    }
    case 'sqlite': {
      const { sqlitePostRepository } = await import('../features/posts/sqlite-repository')
      return sqlitePostRepository
    }
    case 'memory':
    default: {
      const { inMemoryPostRepository } = await import('../features/posts/repository')
      return inMemoryPostRepository
    }
  }
}

export async function getUserRepository(): Promise<UserRepository> {
  switch (ormType) {
    case 'sqlc': {
      const { sqlcUserRepository } = await import('../features/users/postgres-sqlc-repository')
      return sqlcUserRepository
    }
    case 'drizzle': {
      const { drizzleUserRepository } = await import('../features/users/postgres-drizzle-repository')
      return drizzleUserRepository
    }
    case 'sqlite': {
      const { sqliteUserRepository } = await import('../features/users/sqlite-repository')
      return sqliteUserRepository
    }
    case 'memory':
    default: {
      const { inMemoryUserRepository } = await import('../features/users/repository')
      return inMemoryUserRepository
    }
  }
}

// 現在のORM情報を取得
export function getCurrentOrmType(): OrmType {
  return ormType
}

// 初期化時にログ出力
console.log(`📦 Using ORM: ${ormType}`)

