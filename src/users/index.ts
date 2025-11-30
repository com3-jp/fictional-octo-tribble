import { OpenAPIHono } from '@hono/zod-openapi'
import {
  getUsersRoute,
  createUserRoute,
  getUserByIdRoute,
  updateUserRoute,
  patchUserRoute,
  deleteUserRoute,
} from './routes'
import { users } from './store'
import type { User } from './schemas'

const usersApp = new OpenAPIHono()

// ユーザー一覧取得
usersApp.openapi(getUsersRoute, async (c) => {
  const { page = '1', limit = '20', status, search, sort = 'createdAt', order = 'desc' } = c.req.valid('query')

  let filteredUsers = Array.from(users.values())

  // フィルタリング
  if (status) {
    filteredUsers = filteredUsers.filter(u => u.status === status)
  }
  if (search) {
    const searchLower = search.toLowerCase()
    filteredUsers = filteredUsers.filter(u =>
      u.name.toLowerCase().includes(searchLower) ||
      u.email.toLowerCase().includes(searchLower)
    )
  }

  // ソート
  filteredUsers.sort((a, b) => {
    const aVal = a[sort as keyof User] ?? ''
    const bVal = b[sort as keyof User] ?? ''
    if (order === 'asc') {
      return aVal < bVal ? -1 : aVal > bVal ? 1 : 0
    }
    return aVal > bVal ? -1 : aVal < bVal ? 1 : 0
  })

  // ページネーション
  const pageNum = parseInt(page, 10)
  const limitNum = parseInt(limit, 10)
  const total = filteredUsers.length
  const totalPages = Math.ceil(total / limitNum)
  const start = (pageNum - 1) * limitNum
  const paginatedUsers = filteredUsers.slice(start, start + limitNum)

  return c.json({
    data: paginatedUsers,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages,
      hasNext: pageNum < totalPages,
      hasPrev: pageNum > 1,
    },
  }, 200)
})

// ユーザー作成
usersApp.openapi(createUserRoute, async (c) => {
  const body = c.req.valid('json')

  // メール重複チェック
  const existingUser = Array.from(users.values()).find(u => u.email === body.email)
  if (existingUser) {
    return c.json({
      code: 'CONFLICT',
      message: 'このメールアドレスは既に使用されています',
    }, 409)
  }

  const now = new Date().toISOString()
  const newUser: User = {
    id: crypto.randomUUID(),
    email: body.email,
    name: body.name,
    status: 'pending',
    role: body.role ?? 'user',
    profile: { avatar: null, bio: null, website: null },
    createdAt: now,
    updatedAt: now,
  }

  users.set(newUser.id, newUser)
  return c.json(newUser, 201)
})

// ユーザー詳細取得
usersApp.openapi(getUserByIdRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  return c.json(user, 200)
})

// ユーザー更新（全体）
usersApp.openapi(updateUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const body = c.req.valid('json')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  const updatedUser: User = {
    ...user,
    email: body.email,
    name: body.name,
    status: body.status ?? user.status,
    profile: body.profile ?? user.profile,
    updatedAt: new Date().toISOString(),
  }

  users.set(userId, updatedUser)
  return c.json(updatedUser, 200)
})

// ユーザー更新（部分）
usersApp.openapi(patchUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const body = c.req.valid('json')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  const updatedUser: User = {
    ...user,
    ...(body.email && { email: body.email }),
    ...(body.name && { name: body.name }),
    ...(body.status && { status: body.status }),
    ...(body.profile && { profile: { ...user.profile, ...body.profile } }),
    updatedAt: new Date().toISOString(),
  }

  users.set(userId, updatedUser)
  return c.json(updatedUser, 200)
})

// ユーザー削除
usersApp.openapi(deleteUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const user = users.get(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  users.delete(userId)
  return c.body(null, 204)
})

export default usersApp

