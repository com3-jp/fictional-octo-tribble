import { defineConfig } from "drizzle-kit";

export default defineConfig({
	schema: "./src/infrastructure/drizzle-schema.ts",
	out: "./db/drizzle",
	dialect: "postgresql",
	dbCredentials: {
		url: process.env.DATABASE_URL ?? "postgresql://localhost:5432/hono_example",
	},
});
