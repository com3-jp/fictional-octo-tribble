import { OpenAPIHono } from "@hono/zod-openapi";
import { swaggerUI } from "@hono/swagger-ui";
import authApp from "./features/auth";
import postsApp from "./features/posts";
import usersApp from "./features/users";

// ===================
// アプリケーション
// ===================

const app = new OpenAPIHono().basePath("/api/v1");

// サブアプリをマウント
app.route("/auth", authApp);
app.route("/users", usersApp);
app.route("/posts", postsApp);

// OpenAPIドキュメント・Swagger UI（開発環境のみ）
if (process.env.NODE_ENV !== "production") {
	app.doc("/docs", {
		openapi: "3.0.3",
		info: {
			title: "Sample API for Testing",
			description: "WebAPI テスト実装のためのサンプル API 定義",
			version: "1.0.0",
		},
		servers: [
			{ url: "http://localhost:3000/api/v1", description: "Development server" },
		],
	});

	app.get("/ui", swaggerUI({ url: "/api/v1/docs" }));
}

// エラーハンドリング
app.notFound((c) => {
	return c.json(
		{ code: "NOT_FOUND", message: "指定されたリソースが見つかりません" },
		404,
	);
});

app.onError((err, c) => {
	console.error(err);
	return c.json(
		{
			code: "INTERNAL_SERVER_ERROR",
			message: "サーバーで予期せぬエラーが発生しました",
		},
		500,
	);
});

export default app;
