-- name: FindAllUsers :many
SELECT *
FROM users
WHERE
  ($1::user_status IS NULL OR status = $1)
  AND ($2::text IS NULL OR name ILIKE '%' || $2 || '%' OR email ILIKE '%' || $2 || '%')
ORDER BY
  CASE WHEN $3 = 'name' AND $4 = 'asc' THEN name END ASC,
  CASE WHEN $3 = 'name' AND $4 = 'desc' THEN name END DESC,
  CASE WHEN $3 = 'email' AND $4 = 'asc' THEN email END ASC,
  CASE WHEN $3 = 'email' AND $4 = 'desc' THEN email END DESC,
  CASE WHEN $3 = 'created_at' AND $4 = 'asc' THEN created_at END ASC,
  CASE WHEN $3 = 'created_at' AND $4 = 'desc' THEN created_at END DESC,
  created_at DESC
LIMIT $5 OFFSET $6;

-- name: CountUsers :one
SELECT COUNT(*)::int as count
FROM users
WHERE
  ($1::user_status IS NULL OR status = $1)
  AND ($2::text IS NULL OR name ILIKE '%' || $2 || '%' OR email ILIKE '%' || $2 || '%');

-- name: FindUserById :one
SELECT * FROM users WHERE id = $1;

-- name: FindUserByEmail :one
SELECT * FROM users WHERE email = $1;

-- name: InsertUser :exec
INSERT INTO users (id, email, name, status, role, profile, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8);

-- name: UpdateUser :exec
UPDATE users
SET email = $2, name = $3, status = $4, role = $5, profile = $6, updated_at = $7
WHERE id = $1;

-- name: DeleteUser :exec
DELETE FROM users WHERE id = $1;

