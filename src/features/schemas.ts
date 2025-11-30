import { z } from "@hono/zod-openapi";

// エラー関連
export const ErrorSchema = z
	.object({
		code: z.string().openapi({
			description: "エラーコード",
			example: "BAD_REQUEST",
		}),
		message: z.string().openapi({
			description: "エラーメッセージ",
			example: "リクエストの形式が正しくありません",
		}),
		details: z
			.array(
				z.object({
					field: z.string().optional().openapi({
						description: "エラーが発生したフィールド名",
						example: "email",
					}),
					message: z.string().optional().openapi({
						description: "フィールド固有のエラーメッセージ",
						example: "メールアドレスの形式が正しくありません",
					}),
					code: z.string().optional().openapi({
						description: "フィールド固有のエラーコード",
						example: "INVALID_FORMAT",
					}),
				}),
			)
			.optional()
			.openapi({
				description: "詳細なエラー情報",
			}),
	})
	.openapi("Error");

// ページネーション
export const PaginationSchema = z
	.object({
		page: z.number().openapi({ description: "現在のページ番号", example: 1 }),
		limit: z
			.number()
			.openapi({ description: "1ページあたりの件数", example: 20 }),
		total: z.number().openapi({ description: "総件数", example: 150 }),
		totalPages: z.number().openapi({ description: "総ページ数", example: 8 }),
		hasNext: z
			.boolean()
			.openapi({ description: "次のページが存在するか", example: true }),
		hasPrev: z
			.boolean()
			.openapi({ description: "前のページが存在するか", example: false }),
	})
	.openapi("Pagination");

