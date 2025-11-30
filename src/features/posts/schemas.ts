import { z } from "@hono/zod-openapi";
import { PaginationSchema } from "../../shared/schemas";
import { UserSchema } from "../users/schemas";

// ===================
// API スキーマ（リクエスト/レスポンス）
// ===================

// 投稿（レスポンス用）
export const PostSchema = z
	.object({
		id: z.string().uuid().openapi({
			example: "660e8400-e29b-41d4-a716-446655440001",
		}),
		title: z.string().openapi({
			example: "OpenAPIの使い方",
		}),
		content: z.string().openapi({
			example: "OpenAPIは、REST APIを記述するための標準仕様です...",
		}),
		authorId: z.string().uuid().openapi({
			example: "550e8400-e29b-41d4-a716-446655440000",
		}),
		status: z.enum(["draft", "published", "archived"]).openapi({
			example: "published",
		}),
		tags: z.array(z.string()).openapi({
			example: ["API", "OpenAPI", "REST"],
		}),
		publishedAt: z.string().datetime().nullable().openapi({
			example: "2024-01-15T10:00:00Z",
		}),
		createdAt: z.string().datetime().openapi({
			example: "2024-01-14T09:00:00Z",
		}),
		updatedAt: z.string().datetime().openapi({
			example: "2024-01-15T10:00:00Z",
		}),
	})
	.openapi("Post");

// コメント（レスポンス用）
export const CommentSchema = z
	.object({
		id: z.string().uuid().openapi({
			example: "770e8400-e29b-41d4-a716-446655440002",
		}),
		postId: z.string().uuid(),
		authorId: z.string().uuid(),
		content: z.string().openapi({
			example: "とても参考になりました！",
		}),
		createdAt: z.string().datetime(),
		updatedAt: z.string().datetime(),
	})
	.openapi("Comment");

// 投稿詳細（author, comments 含む）
export const PostDetailSchema = PostSchema.extend({
	author: UserSchema.optional(),
	comments: z.array(CommentSchema).optional(),
	commentCount: z.number().optional().openapi({
		example: 5,
	}),
}).openapi("PostDetail");

// 投稿一覧レスポンス
export const PostListResponseSchema = z
	.object({
		data: z.array(PostSchema),
		pagination: PaginationSchema,
	})
	.openapi("PostListResponse");

// コメント一覧レスポンス
export const CommentListResponseSchema = z
	.object({
		data: z.array(CommentSchema),
		pagination: PaginationSchema,
	})
	.openapi("CommentListResponse");

// 投稿作成リクエスト
export const CreatePostRequestSchema = z
	.object({
		title: z
			.string()
			.min(1)
			.max(200)
			.openapi({ example: "新しい投稿タイトル" }),
		content: z.string().min(1).openapi({ example: "投稿の本文です..." }),
		status: z.enum(["draft", "published"]).default("draft").optional(),
		tags: z.array(z.string().max(50)).max(10).optional(),
	})
	.openapi("CreatePostRequest");

// 投稿更新リクエスト
export const UpdatePostRequestSchema = z
	.object({
		title: z.string().min(1).max(200),
		content: z.string().min(1),
		status: z.enum(["draft", "published", "archived"]).optional(),
		tags: z.array(z.string().max(50)).max(10).optional(),
	})
	.openapi("UpdatePostRequest");

// コメント作成リクエスト
export const CreateCommentRequestSchema = z
	.object({
		content: z
			.string()
			.min(1)
			.max(1000)
			.openapi({ example: "コメントの内容です" }),
	})
	.openapi("CreateCommentRequest");
