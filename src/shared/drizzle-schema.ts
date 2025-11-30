import {
	jsonb,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

// ===================
// Enum定義
// ===================

export const userStatusEnum = pgEnum("user_status", [
	"active",
	"inactive",
	"pending",
]);
export const userRoleEnum = pgEnum("user_role", ["admin", "user", "guest"]);
export const postStatusEnum = pgEnum("post_status", [
	"draft",
	"published",
	"archived",
]);

// ===================
// Users テーブル
// ===================

export const users = pgTable("users", {
	id: uuid("id").primaryKey().defaultRandom(),
	email: varchar("email", { length: 255 }).notNull().unique(),
	name: varchar("name", { length: 255 }).notNull(),
	status: userStatusEnum("status").notNull().default("pending"),
	role: userRoleEnum("role").notNull().default("user"),
	profile: jsonb("profile")
		.$type<{
			avatar: string | null;
			bio: string | null;
			website: string | null;
		}>()
		.default({ avatar: null, bio: null, website: null }),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

// ===================
// Posts テーブル
// ===================

export const posts = pgTable("posts", {
	id: uuid("id").primaryKey().defaultRandom(),
	title: varchar("title", { length: 500 }).notNull(),
	content: text("content").notNull(),
	authorId: uuid("author_id")
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	status: postStatusEnum("status").notNull().default("draft"),
	tags: text("tags").array().default([]),
	publishedAt: timestamp("published_at", { withTimezone: true }),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

// ===================
// Comments テーブル
// ===================

export const comments = pgTable("comments", {
	id: uuid("id").primaryKey().defaultRandom(),
	postId: uuid("post_id")
		.notNull()
		.references(() => posts.id, { onDelete: "cascade" }),
	authorId: uuid("author_id")
		.notNull()
		.references(() => users.id, { onDelete: "cascade" }),
	content: text("content").notNull(),
	createdAt: timestamp("created_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
	updatedAt: timestamp("updated_at", { withTimezone: true })
		.notNull()
		.defaultNow(),
});

// ===================
// 型エクスポート
// ===================

export type DbUser = typeof users.$inferSelect;
export type NewDbUser = typeof users.$inferInsert;
export type DbPost = typeof posts.$inferSelect;
export type NewDbPost = typeof posts.$inferInsert;
export type DbComment = typeof comments.$inferSelect;
export type NewDbComment = typeof comments.$inferInsert;
