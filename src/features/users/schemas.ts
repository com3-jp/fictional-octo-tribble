import { z } from "@hono/zod-openapi";
import { PaginationSchema } from "../../shared/schemas";

// ===================
// API スキーマ（リクエスト/レスポンス）
// ===================

// ユーザープロフィール
export const UserProfileSchema = z
	.object({
		avatar: z.string().url().nullable().optional().openapi({
			example: "https://example.com/avatars/user1.jpg",
		}),
		bio: z.string().max(500).nullable().optional().openapi({
			example: "ソフトウェアエンジニアです",
		}),
		website: z.string().url().nullable().optional().openapi({
			example: "https://example.com",
		}),
	})
	.openapi("UserProfile");

// ユーザー（レスポンス用）
export const UserSchema = z
	.object({
		id: z.string().uuid().openapi({
			example: "550e8400-e29b-41d4-a716-446655440000",
		}),
		email: z.string().email().openapi({
			example: "user@example.com",
		}),
		name: z.string().openapi({
			example: "山田太郎",
		}),
		status: z.enum(["active", "inactive", "pending"]).openapi({
			example: "active",
		}),
		role: z.enum(["admin", "user", "guest"]).openapi({
			example: "user",
		}),
		profile: UserProfileSchema.optional(),
		createdAt: z.string().datetime().openapi({
			example: "2024-01-15T09:30:00Z",
		}),
		updatedAt: z.string().datetime().openapi({
			example: "2024-01-20T14:45:00Z",
		}),
	})
	.openapi("User");

// ユーザー一覧レスポンス
export const UserListResponseSchema = z
	.object({
		data: z.array(UserSchema),
		pagination: PaginationSchema,
	})
	.openapi("UserListResponse");

// ユーザー作成リクエスト
export const CreateUserRequestSchema = z
	.object({
		email: z.string().email().openapi({ example: "newuser@example.com" }),
		password: z.string().min(8).max(128).openapi({ example: "SecurePass123!" }),
		name: z.string().min(1).max(100).openapi({ example: "新規ユーザー" }),
		role: z.enum(["admin", "user", "guest"]).default("user").optional(),
	})
	.openapi("CreateUserRequest");

// ユーザー更新リクエスト（全体）
export const UpdateUserRequestSchema = z
	.object({
		email: z.string().email(),
		name: z.string().min(1).max(100),
		status: z.enum(["active", "inactive", "pending"]).optional(),
		profile: UserProfileSchema.optional(),
	})
	.openapi("UpdateUserRequest");

// ユーザー更新リクエスト（部分）
export const PatchUserRequestSchema = z
	.object({
		email: z.string().email().optional(),
		name: z.string().min(1).max(100).optional(),
		status: z.enum(["active", "inactive", "pending"]).optional(),
		profile: UserProfileSchema.optional(),
	})
	.openapi("PatchUserRequest");
