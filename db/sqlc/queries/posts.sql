-- name: FindAllPosts :many
SELECT *
FROM posts
WHERE
  (sqlc.arg(author_id)::uuid IS NULL OR author_id = sqlc.arg(author_id))
  AND (sqlc.arg(published_after)::timestamptz IS NULL OR published_at >= sqlc.arg(published_after))
ORDER BY created_at DESC
LIMIT sqlc.arg(query_limit) OFFSET sqlc.arg(query_offset);

-- name: CountPosts :one
SELECT COUNT(*)::int as count
FROM posts
WHERE
  (sqlc.arg(author_id)::uuid IS NULL OR author_id = sqlc.arg(author_id))
  AND (sqlc.arg(published_after)::timestamptz IS NULL OR published_at >= sqlc.arg(published_after));

-- name: FindPostsByTags :many
SELECT DISTINCT p.*
FROM posts p
JOIN unnest(sqlc.arg(tags)::text[]) AS t(tag) ON t.tag = ANY(p.tags)
WHERE
  (sqlc.arg(author_id)::uuid IS NULL OR p.author_id = sqlc.arg(author_id))
  AND (sqlc.arg(published_after)::timestamptz IS NULL OR p.published_at >= sqlc.arg(published_after))
ORDER BY p.created_at DESC
LIMIT sqlc.arg(query_limit) OFFSET sqlc.arg(query_offset);

-- name: CountPostsByTags :one
SELECT COUNT(DISTINCT p.id)::int as count
FROM posts p
JOIN unnest(sqlc.arg(tags)::text[]) AS t(tag) ON t.tag = ANY(p.tags)
WHERE
  (sqlc.arg(author_id)::uuid IS NULL OR p.author_id = sqlc.arg(author_id))
  AND (sqlc.arg(published_after)::timestamptz IS NULL OR p.published_at >= sqlc.arg(published_after));

-- name: FindPostById :one
SELECT * FROM posts WHERE id = sqlc.arg(id);

-- name: InsertPost :exec
INSERT INTO posts (id, title, content, author_id, status, tags, published_at, created_at, updated_at)
VALUES (sqlc.arg(id), sqlc.arg(title), sqlc.arg(content), sqlc.arg(author_id), sqlc.arg(status), sqlc.arg(tags), sqlc.arg(published_at), sqlc.arg(created_at), sqlc.arg(updated_at));

-- name: UpdatePost :exec
UPDATE posts
SET title = sqlc.arg(title), content = sqlc.arg(content), status = sqlc.arg(status), tags = sqlc.arg(tags), published_at = sqlc.arg(published_at), updated_at = sqlc.arg(updated_at)
WHERE id = sqlc.arg(id);

-- name: DeletePost :exec
DELETE FROM posts WHERE id = sqlc.arg(id);

-- name: FindCommentsByPostId :many
SELECT *
FROM comments
WHERE post_id = sqlc.arg(post_id)
ORDER BY created_at ASC
LIMIT sqlc.arg(query_limit) OFFSET sqlc.arg(query_offset);

-- name: CountCommentsByPostId :one
SELECT COUNT(*)::int as count
FROM comments
WHERE post_id = sqlc.arg(post_id);

-- name: InsertComment :exec
INSERT INTO comments (id, post_id, author_id, content, created_at, updated_at)
VALUES (sqlc.arg(id), sqlc.arg(post_id), sqlc.arg(author_id), sqlc.arg(content), sqlc.arg(created_at), sqlc.arg(updated_at));

-- name: UpdateComment :exec
UPDATE comments
SET content = sqlc.arg(content), updated_at = sqlc.arg(updated_at)
WHERE id = sqlc.arg(id);
