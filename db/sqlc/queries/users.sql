-- name: FindAllUsers :many
SELECT *
FROM users
WHERE
  (sqlc.arg(status)::user_status IS NULL OR status = sqlc.arg(status))
  AND (sqlc.arg(search)::text IS NULL OR name ILIKE '%' || sqlc.arg(search) || '%' OR email ILIKE '%' || sqlc.arg(search) || '%')
ORDER BY
  CASE WHEN sqlc.arg(sort_column) = 'name' AND sqlc.arg(sort_order) = 'asc' THEN name END ASC,
  CASE WHEN sqlc.arg(sort_column) = 'name' AND sqlc.arg(sort_order) = 'desc' THEN name END DESC,
  CASE WHEN sqlc.arg(sort_column) = 'email' AND sqlc.arg(sort_order) = 'asc' THEN email END ASC,
  CASE WHEN sqlc.arg(sort_column) = 'email' AND sqlc.arg(sort_order) = 'desc' THEN email END DESC,
  CASE WHEN sqlc.arg(sort_column) = 'created_at' AND sqlc.arg(sort_order) = 'asc' THEN created_at END ASC,
  CASE WHEN sqlc.arg(sort_column) = 'created_at' AND sqlc.arg(sort_order) = 'desc' THEN created_at END DESC,
  created_at DESC
LIMIT sqlc.arg(query_limit) OFFSET sqlc.arg(query_offset);

-- name: CountUsers :one
SELECT COUNT(*)::int as count
FROM users
WHERE
  (sqlc.arg(status)::user_status IS NULL OR status = sqlc.arg(status))
  AND (sqlc.arg(search)::text IS NULL OR name ILIKE '%' || sqlc.arg(search) || '%' OR email ILIKE '%' || sqlc.arg(search) || '%');

-- name: FindUserById :one
SELECT * FROM users WHERE id = sqlc.arg(id);

-- name: FindUserByEmail :one
SELECT * FROM users WHERE email = sqlc.arg(email);

-- name: InsertUser :exec
INSERT INTO users (id, email, name, status, role, profile, created_at, updated_at)
VALUES (sqlc.arg(id), sqlc.arg(email), sqlc.arg(name), sqlc.arg(status), sqlc.arg(role), sqlc.arg(profile), sqlc.arg(created_at), sqlc.arg(updated_at));

-- name: UpdateUser :exec
UPDATE users
SET email = sqlc.arg(email), name = sqlc.arg(name), status = sqlc.arg(status), role = sqlc.arg(role), profile = sqlc.arg(profile), updated_at = sqlc.arg(updated_at)
WHERE id = sqlc.arg(id);

-- name: DeleteUser :exec
DELETE FROM users WHERE id = sqlc.arg(id);
