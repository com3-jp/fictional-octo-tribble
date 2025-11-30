/**
 * リポジトリファクトリ
 *
 * 環境変数 ORM_TYPE でリポジトリ実装を切り替え
 * - 'sqlc': sqlc (PostgreSQL)
 * - 'drizzle': Drizzle ORM (PostgreSQL)
 * - 'sqlite': SQLite (Bun SQLite)
 * - 'memory': インメモリ（デフォルト）
 */

import type { PostRepository } from "../domain/posts";
import type { UserRepository } from "../domain/users";

type OrmType = "sqlc" | "drizzle" | "sqlite" | "memory";

const ormType = (process.env.ORM_TYPE ?? "memory") as OrmType;

// 遅延ロードでリポジトリを取得
export async function getPostRepository(): Promise<PostRepository> {
	switch (ormType) {
		case "sqlc": {
			const { sqlcPostRepository } = await import(
				"./repositories/posts/postgres-sqlc"
			);
			return sqlcPostRepository;
		}
		case "drizzle": {
			const { drizzlePostRepository } = await import(
				"./repositories/posts/postgres-drizzle"
			);
			return drizzlePostRepository;
		}
		case "sqlite": {
			const { sqlitePostRepository } = await import(
				"./repositories/posts/sqlite"
			);
			return sqlitePostRepository;
		}
		default: {
			const { inMemoryPostRepository } = await import(
				"./repositories/posts/in-memory"
			);
			return inMemoryPostRepository;
		}
	}
}

export async function getUserRepository(): Promise<UserRepository> {
	switch (ormType) {
		case "sqlc": {
			const { sqlcUserRepository } = await import(
				"./repositories/users/postgres-sqlc"
			);
			return sqlcUserRepository;
		}
		case "drizzle": {
			const { drizzleUserRepository } = await import(
				"./repositories/users/postgres-drizzle"
			);
			return drizzleUserRepository;
		}
		case "sqlite": {
			const { sqliteUserRepository } = await import(
				"./repositories/users/sqlite"
			);
			return sqliteUserRepository;
		}
		default: {
			const { inMemoryUserRepository } = await import(
				"./repositories/users/in-memory"
			);
			return inMemoryUserRepository;
		}
	}
}

// 現在のORM情報を取得
export function getCurrentOrmType(): OrmType {
	return ormType;
}

// 初期化時にログ出力
console.log(`📦 Using ORM: ${ormType}`);
