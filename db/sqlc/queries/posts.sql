-- name: FindAllPosts :many
SELECT *
FROM posts
WHERE
  ($1::uuid IS NULL OR author_id = $1)
  AND ($2::timestamptz IS NULL OR published_at >= $2)
ORDER BY created_at DESC
LIMIT $3 OFFSET $4;

-- name: CountPosts :one
SELECT COUNT(*)::int as count
FROM posts
WHERE
  ($1::uuid IS NULL OR author_id = $1)
  AND ($2::timestamptz IS NULL OR published_at >= $2);

-- name: FindPostsByTags :many
SELECT DISTINCT p.*
FROM posts p
JOIN unnest($1::text[]) AS t(tag) ON t.tag = ANY(p.tags)
WHERE
  ($2::uuid IS NULL OR p.author_id = $2)
  AND ($3::timestamptz IS NULL OR p.published_at >= $3)
ORDER BY p.created_at DESC
LIMIT $4 OFFSET $5;

-- name: CountPostsByTags :one
SELECT COUNT(DISTINCT p.id)::int as count
FROM posts p
JOIN unnest($1::text[]) AS t(tag) ON t.tag = ANY(p.tags)
WHERE
  ($2::uuid IS NULL OR p.author_id = $2)
  AND ($3::timestamptz IS NULL OR p.published_at >= $3);

-- name: FindPostById :one
SELECT * FROM posts WHERE id = $1;

-- name: InsertPost :exec
INSERT INTO posts (id, title, content, author_id, status, tags, published_at, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9);

-- name: UpdatePost :exec
UPDATE posts
SET title = $2, content = $3, status = $4, tags = $5, published_at = $6, updated_at = $7
WHERE id = $1;

-- name: DeletePost :exec
DELETE FROM posts WHERE id = $1;

-- name: FindCommentsByPostId :many
SELECT *
FROM comments
WHERE post_id = $1
ORDER BY created_at ASC
LIMIT $2 OFFSET $3;

-- name: CountCommentsByPostId :one
SELECT COUNT(*)::int as count
FROM comments
WHERE post_id = $1;

-- name: InsertComment :exec
INSERT INTO comments (id, post_id, author_id, content, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, $6);

-- name: UpdateComment :exec
UPDATE comments
SET content = $2, updated_at = $3
WHERE id = $1;

