import { z } from "@hono/zod-openapi";

export const LoginRequestSchema = z
	.object({
		email: z.string().email().openapi({
			example: "user@example.com",
		}),
		password: z.string().min(8).openapi({
			example: "SecurePass123!",
		}),
	})
	.openapi("LoginRequest");

export const LoginResponseSchema = z
	.object({
		accessToken: z.string().openapi({
			description: "JWTアクセストークン",
			example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
		}),
		refreshToken: z.string().openapi({
			description: "リフレッシュトークン",
			example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
		}),
		expiresIn: z.number().openapi({
			description: "アクセストークンの有効期限（秒）",
			example: 3600,
		}),
		tokenType: z.string().openapi({
			example: "Bearer",
		}),
	})
	.openapi("LoginResponse");

export const RefreshTokenRequestSchema = z
	.object({
		refreshToken: z.string().openapi({
			description: "リフレッシュトークン",
			example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
		}),
	})
	.openapi("RefreshTokenRequest");
