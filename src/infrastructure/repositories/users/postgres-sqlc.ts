/**
 * sqlc を使った PostgreSQL リポジトリ実装
 */

import type {
	FindUsersParams,
	PaginatedResult,
	User,
	UserRepository,
} from "../../../domain/users";
import {
	countUsers,
	deleteUser,
	type FindAllUsersRow,
	findAllUsers,
	findUserByEmail,
	findUserById,
	insertUser,
	updateUser,
} from "../../../generated/sqlc/users_sql";
import { pool } from "../../postgres";

// ===================
// ヘルパー関数
// ===================

function rowToUser(row: FindAllUsersRow): User {
	return {
		id: row.id,
		email: row.email,
		name: row.name,
		status: row.status as User["status"],
		role: row.role as User["role"],
		profile: row.profile ?? undefined,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

// ===================
// sqlc リポジトリ実装
// ===================

export class SqlcUserRepository implements UserRepository {
	async findAll(params: FindUsersParams): Promise<PaginatedResult<User>> {
		const client = await pool.connect();
		try {
			const offset = (params.page - 1) * params.limit;

			// 総件数を取得
			const countResult = await countUsers(client, {
				status: params.status ?? (null as unknown as string),
				search: params.search ?? (null as unknown as string),
			});
			const total = countResult?.count ?? 0;

			// データを取得
			const sortColumn = params.sort ?? "created_at";
			const sortOrder = params.order ?? "desc";

			const rows = await findAllUsers(client, {
				status: params.status ?? (null as unknown as string),
				search: params.search ?? (null as unknown as string),
				sortColumn,
				sortOrder,
				queryLimit: String(params.limit),
				queryOffset: String(offset),
			});

			const totalPages = Math.ceil(total / params.limit);

			return {
				data: rows.map(rowToUser),
				pagination: {
					page: params.page,
					limit: params.limit,
					total,
					totalPages,
					hasNext: params.page < totalPages,
					hasPrev: params.page > 1,
				},
			};
		} finally {
			client.release();
		}
	}

	async findById(id: string): Promise<User | null> {
		const client = await pool.connect();
		try {
			const row = await findUserById(client, { id });
			if (!row) return null;
			return rowToUser(row);
		} finally {
			client.release();
		}
	}

	async findByEmail(email: string): Promise<User | null> {
		const client = await pool.connect();
		try {
			const row = await findUserByEmail(client, { email });
			if (!row) return null;
			return rowToUser(row);
		} finally {
			client.release();
		}
	}

	async save(user: User): Promise<void> {
		const client = await pool.connect();
		try {
			// まず既存のユーザーを確認
			const existing = await findUserById(client, { id: user.id });

			if (existing) {
				// 更新
				await updateUser(client, {
					id: user.id,
					email: user.email,
					name: user.name,
					status: user.status,
					role: user.role,
					profile: user.profile ?? { avatar: null, bio: null, website: null },
					updatedAt: new Date(user.updatedAt),
				});
			} else {
				// 新規作成
				await insertUser(client, {
					id: user.id,
					email: user.email,
					name: user.name,
					status: user.status,
					role: user.role,
					profile: user.profile ?? { avatar: null, bio: null, website: null },
					createdAt: new Date(user.createdAt),
					updatedAt: new Date(user.updatedAt),
				});
			}
		} finally {
			client.release();
		}
	}

	async delete(id: string): Promise<void> {
		const client = await pool.connect();
		try {
			await deleteUser(client, { id });
		} finally {
			client.release();
		}
	}
}

// シングルトンインスタンス
export const sqlcUserRepository = new SqlcUserRepository();
