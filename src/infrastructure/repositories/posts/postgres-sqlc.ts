/**
 * sqlc を使った PostgreSQL リポジトリ実装
 *
 * 注意: このファイルは sqlc で生成されたコードを使用します。
 * 生成コマンド: cd db/sqlc && sqlc generate
 *
 * 生成されるファイル: src/generated/sqlc/
 */

import type {
	Comment,
	FindCommentsParams,
	FindPostsParams,
	PaginatedResult,
	Post,
	PostRepository,
} from "../../../domain/posts";
import {
	countCommentsByPostId,
	countPosts,
	countPostsByTags,
	deletePost,
	type FindAllPostsRow,
	type FindCommentsByPostIdRow,
	findAllPosts,
	findCommentsByPostId,
	findPostById,
	findPostsByTags,
	insertComment,
	insertPost,
	updateComment,
	updatePost,
} from "../../../generated/sqlc/posts_sql";
import { pool } from "../../postgres";

// ===================
// ヘルパー関数
// ===================

function rowToPost(row: FindAllPostsRow): Post {
	return {
		id: row.id,
		title: row.title,
		content: row.content,
		authorId: row.authorId,
		status: row.status as Post["status"],
		tags: row.tags ?? [],
		publishedAt: row.publishedAt?.toISOString() ?? null,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

function rowToComment(row: FindCommentsByPostIdRow): Comment {
	return {
		id: row.id,
		postId: row.postId,
		authorId: row.authorId,
		content: row.content,
		createdAt: row.createdAt.toISOString(),
		updatedAt: row.updatedAt.toISOString(),
	};
}

// ===================
// sqlc リポジトリ実装
// ===================

export class SqlcPostRepository implements PostRepository {
	async findAll(params: FindPostsParams): Promise<PaginatedResult<Post>> {
		const client = await pool.connect();
		try {
			const offset = (params.page - 1) * params.limit;
			const authorId = params.authorId ?? (null as unknown as string);
			const publishedAfter = params.publishedAfter
				? new Date(params.publishedAfter)
				: (null as unknown as Date);

			let rows: FindAllPostsRow[];
			let total: number;

			if (params.tags && params.tags.length > 0) {
				// タグフィルタありの場合
				const countResult = await countPostsByTags(client, {
					tags: params.tags,
					authorId,
					publishedAfter,
				});
				total = countResult?.count ?? 0;

				rows = await findPostsByTags(client, {
					tags: params.tags,
					authorId,
					publishedAfter,
					queryLimit: String(params.limit),
					queryOffset: String(offset),
				});
			} else {
				// タグフィルタなしの場合
				const countResult = await countPosts(client, {
					authorId,
					publishedAfter,
				});
				total = countResult?.count ?? 0;

				rows = await findAllPosts(client, {
					authorId,
					publishedAfter,
					queryLimit: String(params.limit),
					queryOffset: String(offset),
				});
			}

			const totalPages = Math.ceil(total / params.limit);

			return {
				data: rows.map(rowToPost),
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

	async findById(id: string): Promise<Post | null> {
		const client = await pool.connect();
		try {
			const row = await findPostById(client, { id });
			if (!row) return null;
			return rowToPost(row);
		} finally {
			client.release();
		}
	}

	async save(post: Post): Promise<void> {
		const client = await pool.connect();
		try {
			// まず既存の投稿を確認
			const existing = await findPostById(client, { id: post.id });

			if (existing) {
				// 更新
				await updatePost(client, {
					id: post.id,
					title: post.title,
					content: post.content,
					status: post.status,
					tags: post.tags,
					publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
					updatedAt: new Date(post.updatedAt),
				});
			} else {
				// 新規作成
				await insertPost(client, {
					id: post.id,
					title: post.title,
					content: post.content,
					authorId: post.authorId,
					status: post.status,
					tags: post.tags,
					publishedAt: post.publishedAt ? new Date(post.publishedAt) : null,
					createdAt: new Date(post.createdAt),
					updatedAt: new Date(post.updatedAt),
				});
			}
		} finally {
			client.release();
		}
	}

	async delete(id: string): Promise<void> {
		const client = await pool.connect();
		try {
			await deletePost(client, { id });
		} finally {
			client.release();
		}
	}

	async findComments(
		postId: string,
		params: FindCommentsParams,
	): Promise<PaginatedResult<Comment>> {
		const client = await pool.connect();
		try {
			const offset = (params.page - 1) * params.limit;

			const countResult = await countCommentsByPostId(client, { postId });
			const total = countResult?.count ?? 0;

			const rows = await findCommentsByPostId(client, {
				postId,
				queryLimit: String(params.limit),
				queryOffset: String(offset),
			});

			const totalPages = Math.ceil(total / params.limit);

			return {
				data: rows.map(rowToComment),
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

	async saveComment(comment: Comment): Promise<void> {
		const client = await pool.connect();
		try {
			// コメントは更新の判定が難しいため、insertのみサポート
			// 既存の場合はupdateを試みる
			try {
				await insertComment(client, {
					id: comment.id,
					postId: comment.postId,
					authorId: comment.authorId,
					content: comment.content,
					createdAt: new Date(comment.createdAt),
					updatedAt: new Date(comment.updatedAt),
				});
			} catch {
				// 既存の場合は更新
				await updateComment(client, {
					id: comment.id,
					content: comment.content,
					updatedAt: new Date(comment.updatedAt),
				});
			}
		} finally {
			client.release();
		}
	}
}

// シングルトンインスタンス
export const sqlcPostRepository = new SqlcPostRepository();
