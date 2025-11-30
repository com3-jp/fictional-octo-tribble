import { QueryArrayConfig, QueryArrayResult } from "pg";

interface Client {
    query: (config: QueryArrayConfig) => Promise<QueryArrayResult>;
}

export const findAllPostsQuery = `-- name: FindAllPosts :many
SELECT id, title, content, author_id, status, tags, published_at, created_at, updated_at
FROM posts
WHERE
  ($1::uuid IS NULL OR author_id = $1)
  AND ($2::timestamptz IS NULL OR published_at >= $2)
ORDER BY created_at DESC
LIMIT $4 OFFSET $3`;

export interface FindAllPostsArgs {
    authorId: string;
    publishedAfter: Date;
    queryOffset: string;
    queryLimit: string;
}

export interface FindAllPostsRow {
    id: string;
    title: string;
    content: string;
    authorId: string;
    status: string;
    tags: string[] | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function findAllPosts(client: Client, args: FindAllPostsArgs): Promise<FindAllPostsRow[]> {
    const result = await client.query({
        text: findAllPostsQuery,
        values: [args.authorId, args.publishedAfter, args.queryOffset, args.queryLimit],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            title: row[1],
            content: row[2],
            authorId: row[3],
            status: row[4],
            tags: row[5],
            publishedAt: row[6],
            createdAt: row[7],
            updatedAt: row[8]
        };
    });
}

export const countPostsQuery = `-- name: CountPosts :one
SELECT COUNT(*)::int as count
FROM posts
WHERE
  ($1::uuid IS NULL OR author_id = $1)
  AND ($2::timestamptz IS NULL OR published_at >= $2)`;

export interface CountPostsArgs {
    authorId: string;
    publishedAfter: Date;
}

export interface CountPostsRow {
    count: number;
}

export async function countPosts(client: Client, args: CountPostsArgs): Promise<CountPostsRow | null> {
    const result = await client.query({
        text: countPostsQuery,
        values: [args.authorId, args.publishedAfter],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        count: row[0]
    };
}

export const findPostsByTagsQuery = `-- name: FindPostsByTags :many
SELECT DISTINCT p.id, p.title, p.content, p.author_id, p.status, p.tags, p.published_at, p.created_at, p.updated_at
FROM posts p
JOIN unnest($1::text[]) AS t(tag) ON t.tag = ANY(p.tags)
WHERE
  ($2::uuid IS NULL OR p.author_id = $2)
  AND ($3::timestamptz IS NULL OR p.published_at >= $3)
ORDER BY p.created_at DESC
LIMIT $5 OFFSET $4`;

export interface FindPostsByTagsArgs {
    tags: string[];
    authorId: string;
    publishedAfter: Date;
    queryOffset: string;
    queryLimit: string;
}

export interface FindPostsByTagsRow {
    id: string;
    title: string;
    content: string;
    authorId: string;
    status: string;
    tags: string[] | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function findPostsByTags(client: Client, args: FindPostsByTagsArgs): Promise<FindPostsByTagsRow[]> {
    const result = await client.query({
        text: findPostsByTagsQuery,
        values: [args.tags, args.authorId, args.publishedAfter, args.queryOffset, args.queryLimit],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            title: row[1],
            content: row[2],
            authorId: row[3],
            status: row[4],
            tags: row[5],
            publishedAt: row[6],
            createdAt: row[7],
            updatedAt: row[8]
        };
    });
}

export const countPostsByTagsQuery = `-- name: CountPostsByTags :one
SELECT COUNT(DISTINCT p.id)::int as count
FROM posts p
JOIN unnest($1::text[]) AS t(tag) ON t.tag = ANY(p.tags)
WHERE
  ($2::uuid IS NULL OR p.author_id = $2)
  AND ($3::timestamptz IS NULL OR p.published_at >= $3)`;

export interface CountPostsByTagsArgs {
    tags: string[];
    authorId: string;
    publishedAfter: Date;
}

export interface CountPostsByTagsRow {
    count: number;
}

export async function countPostsByTags(client: Client, args: CountPostsByTagsArgs): Promise<CountPostsByTagsRow | null> {
    const result = await client.query({
        text: countPostsByTagsQuery,
        values: [args.tags, args.authorId, args.publishedAfter],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        count: row[0]
    };
}

export const findPostByIdQuery = `-- name: FindPostById :one
SELECT id, title, content, author_id, status, tags, published_at, created_at, updated_at FROM posts WHERE id = $1`;

export interface FindPostByIdArgs {
    id: string;
}

export interface FindPostByIdRow {
    id: string;
    title: string;
    content: string;
    authorId: string;
    status: string;
    tags: string[] | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function findPostById(client: Client, args: FindPostByIdArgs): Promise<FindPostByIdRow | null> {
    const result = await client.query({
        text: findPostByIdQuery,
        values: [args.id],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0],
        title: row[1],
        content: row[2],
        authorId: row[3],
        status: row[4],
        tags: row[5],
        publishedAt: row[6],
        createdAt: row[7],
        updatedAt: row[8]
    };
}

export const insertPostQuery = `-- name: InsertPost :exec
INSERT INTO posts (id, title, content, author_id, status, tags, published_at, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`;

export interface InsertPostArgs {
    id: string;
    title: string;
    content: string;
    authorId: string;
    status: string;
    tags: string[] | null;
    publishedAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function insertPost(client: Client, args: InsertPostArgs): Promise<void> {
    await client.query({
        text: insertPostQuery,
        values: [args.id, args.title, args.content, args.authorId, args.status, args.tags, args.publishedAt, args.createdAt, args.updatedAt],
        rowMode: "array"
    });
}

export const updatePostQuery = `-- name: UpdatePost :exec
UPDATE posts
SET title = $1, content = $2, status = $3, tags = $4, published_at = $5, updated_at = $6
WHERE id = $7`;

export interface UpdatePostArgs {
    title: string;
    content: string;
    status: string;
    tags: string[] | null;
    publishedAt: Date | null;
    updatedAt: Date;
    id: string;
}

export async function updatePost(client: Client, args: UpdatePostArgs): Promise<void> {
    await client.query({
        text: updatePostQuery,
        values: [args.title, args.content, args.status, args.tags, args.publishedAt, args.updatedAt, args.id],
        rowMode: "array"
    });
}

export const deletePostQuery = `-- name: DeletePost :exec
DELETE FROM posts WHERE id = $1`;

export interface DeletePostArgs {
    id: string;
}

export async function deletePost(client: Client, args: DeletePostArgs): Promise<void> {
    await client.query({
        text: deletePostQuery,
        values: [args.id],
        rowMode: "array"
    });
}

export const findCommentsByPostIdQuery = `-- name: FindCommentsByPostId :many
SELECT id, post_id, author_id, content, created_at, updated_at
FROM comments
WHERE post_id = $1
ORDER BY created_at ASC
LIMIT $3 OFFSET $2`;

export interface FindCommentsByPostIdArgs {
    postId: string;
    queryOffset: string;
    queryLimit: string;
}

export interface FindCommentsByPostIdRow {
    id: string;
    postId: string;
    authorId: string;
    content: string;
    createdAt: Date;
    updatedAt: Date;
}

export async function findCommentsByPostId(client: Client, args: FindCommentsByPostIdArgs): Promise<FindCommentsByPostIdRow[]> {
    const result = await client.query({
        text: findCommentsByPostIdQuery,
        values: [args.postId, args.queryOffset, args.queryLimit],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            postId: row[1],
            authorId: row[2],
            content: row[3],
            createdAt: row[4],
            updatedAt: row[5]
        };
    });
}

export const countCommentsByPostIdQuery = `-- name: CountCommentsByPostId :one
SELECT COUNT(*)::int as count
FROM comments
WHERE post_id = $1`;

export interface CountCommentsByPostIdArgs {
    postId: string;
}

export interface CountCommentsByPostIdRow {
    count: number;
}

export async function countCommentsByPostId(client: Client, args: CountCommentsByPostIdArgs): Promise<CountCommentsByPostIdRow | null> {
    const result = await client.query({
        text: countCommentsByPostIdQuery,
        values: [args.postId],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        count: row[0]
    };
}

export const insertCommentQuery = `-- name: InsertComment :exec
INSERT INTO comments (id, post_id, author_id, content, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, $6)`;

export interface InsertCommentArgs {
    id: string;
    postId: string;
    authorId: string;
    content: string;
    createdAt: Date;
    updatedAt: Date;
}

export async function insertComment(client: Client, args: InsertCommentArgs): Promise<void> {
    await client.query({
        text: insertCommentQuery,
        values: [args.id, args.postId, args.authorId, args.content, args.createdAt, args.updatedAt],
        rowMode: "array"
    });
}

export const updateCommentQuery = `-- name: UpdateComment :exec
UPDATE comments
SET content = $1, updated_at = $2
WHERE id = $3`;

export interface UpdateCommentArgs {
    content: string;
    updatedAt: Date;
    id: string;
}

export async function updateComment(client: Client, args: UpdateCommentArgs): Promise<void> {
    await client.query({
        text: updateCommentQuery,
        values: [args.content, args.updatedAt, args.id],
        rowMode: "array"
    });
}

