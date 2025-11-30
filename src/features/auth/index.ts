import { OpenAPIHono } from "@hono/zod-openapi";
import { loginRoute, refreshTokenRoute } from "./routes";

const authApp = new OpenAPIHono();

// ログインエンドポイント
authApp.openapi(loginRoute, async (c) => {
	const { email, password } = c.req.valid("json");

	if (email === "user@example.com" && password === "SecurePass123!") {
		return c.json(
			{
				accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.access",
				refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.refresh",
				expiresIn: 3600,
				tokenType: "Bearer",
			},
			200,
		);
	}

	return c.json(
		{
			code: "UNAUTHORIZED",
			message: "メールアドレスまたはパスワードが正しくありません",
		},
		401,
	);
});

// トークンリフレッシュエンドポイント
authApp.openapi(refreshTokenRoute, async (c) => {
	const { refreshToken } = c.req.valid("json");

	// デモ用：有効なリフレッシュトークンかチェック
	if (refreshToken === "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.refresh") {
		return c.json(
			{
				accessToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.newaccess",
				refreshToken: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.demo.newrefresh",
				expiresIn: 3600,
				tokenType: "Bearer",
			},
			200,
		);
	}

	return c.json(
		{
			code: "UNAUTHORIZED",
			message: "無効なリフレッシュトークンです",
		},
		401,
	);
});

export default authApp;
