import { QueryArrayConfig, QueryArrayResult } from "pg";

interface Client {
    query: (config: QueryArrayConfig) => Promise<QueryArrayResult>;
}

export const findAllUsersQuery = `-- name: FindAllUsers :many
SELECT id, email, name, status, role, profile, created_at, updated_at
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
LIMIT $6 OFFSET $5`;

export interface FindAllUsersArgs {
    status: string;
    search: string;
    sortColumn: string | null;
    sortOrder: string | null;
    queryOffset: string;
    queryLimit: string;
}

export interface FindAllUsersRow {
    id: string;
    email: string;
    name: string;
    status: string;
    role: string;
    profile: any | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function findAllUsers(client: Client, args: FindAllUsersArgs): Promise<FindAllUsersRow[]> {
    const result = await client.query({
        text: findAllUsersQuery,
        values: [args.status, args.search, args.sortColumn, args.sortOrder, args.queryOffset, args.queryLimit],
        rowMode: "array"
    });
    return result.rows.map(row => {
        return {
            id: row[0],
            email: row[1],
            name: row[2],
            status: row[3],
            role: row[4],
            profile: row[5],
            createdAt: row[6],
            updatedAt: row[7]
        };
    });
}

export const countUsersQuery = `-- name: CountUsers :one
SELECT COUNT(*)::int as count
FROM users
WHERE
  ($1::user_status IS NULL OR status = $1)
  AND ($2::text IS NULL OR name ILIKE '%' || $2 || '%' OR email ILIKE '%' || $2 || '%')`;

export interface CountUsersArgs {
    status: string;
    search: string;
}

export interface CountUsersRow {
    count: number;
}

export async function countUsers(client: Client, args: CountUsersArgs): Promise<CountUsersRow | null> {
    const result = await client.query({
        text: countUsersQuery,
        values: [args.status, args.search],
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

export const findUserByIdQuery = `-- name: FindUserById :one
SELECT id, email, name, status, role, profile, created_at, updated_at FROM users WHERE id = $1`;

export interface FindUserByIdArgs {
    id: string;
}

export interface FindUserByIdRow {
    id: string;
    email: string;
    name: string;
    status: string;
    role: string;
    profile: any | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function findUserById(client: Client, args: FindUserByIdArgs): Promise<FindUserByIdRow | null> {
    const result = await client.query({
        text: findUserByIdQuery,
        values: [args.id],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0],
        email: row[1],
        name: row[2],
        status: row[3],
        role: row[4],
        profile: row[5],
        createdAt: row[6],
        updatedAt: row[7]
    };
}

export const findUserByEmailQuery = `-- name: FindUserByEmail :one
SELECT id, email, name, status, role, profile, created_at, updated_at FROM users WHERE email = $1`;

export interface FindUserByEmailArgs {
    email: string;
}

export interface FindUserByEmailRow {
    id: string;
    email: string;
    name: string;
    status: string;
    role: string;
    profile: any | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function findUserByEmail(client: Client, args: FindUserByEmailArgs): Promise<FindUserByEmailRow | null> {
    const result = await client.query({
        text: findUserByEmailQuery,
        values: [args.email],
        rowMode: "array"
    });
    if (result.rows.length !== 1) {
        return null;
    }
    const row = result.rows[0];
    return {
        id: row[0],
        email: row[1],
        name: row[2],
        status: row[3],
        role: row[4],
        profile: row[5],
        createdAt: row[6],
        updatedAt: row[7]
    };
}

export const insertUserQuery = `-- name: InsertUser :exec
INSERT INTO users (id, email, name, status, role, profile, created_at, updated_at)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`;

export interface InsertUserArgs {
    id: string;
    email: string;
    name: string;
    status: string;
    role: string;
    profile: any | null;
    createdAt: Date;
    updatedAt: Date;
}

export async function insertUser(client: Client, args: InsertUserArgs): Promise<void> {
    await client.query({
        text: insertUserQuery,
        values: [args.id, args.email, args.name, args.status, args.role, args.profile, args.createdAt, args.updatedAt],
        rowMode: "array"
    });
}

export const updateUserQuery = `-- name: UpdateUser :exec
UPDATE users
SET email = $1, name = $2, status = $3, role = $4, profile = $5, updated_at = $6
WHERE id = $7`;

export interface UpdateUserArgs {
    email: string;
    name: string;
    status: string;
    role: string;
    profile: any | null;
    updatedAt: Date;
    id: string;
}

export async function updateUser(client: Client, args: UpdateUserArgs): Promise<void> {
    await client.query({
        text: updateUserQuery,
        values: [args.email, args.name, args.status, args.role, args.profile, args.updatedAt, args.id],
        rowMode: "array"
    });
}

export const deleteUserQuery = `-- name: DeleteUser :exec
DELETE FROM users WHERE id = $1`;

export interface DeleteUserArgs {
    id: string;
}

export async function deleteUser(client: Client, args: DeleteUserArgs): Promise<void> {
    await client.query({
        text: deleteUserQuery,
        values: [args.id],
        rowMode: "array"
    });
}

