import { OpenAPIHono } from '@hono/zod-openapi'
import {
  getUsersRoute,
  createUserRoute,
  getUserByIdRoute,
  updateUserRoute,
  patchUserRoute,
  deleteUserRoute,
} from './routes'
import { inMemoryUserRepository } from './repository'
import { sqliteUserRepository } from './sqlite-repository'
import { createUser, updateUser, patchUser } from '../../domain/users'
import type { UserStatus } from '../../domain/users'

// 環境変数でリポジトリを切り替え（デフォルト: sqlite）
const useInMemory = process.env.DATABASE_TYPE === 'memory'
const userRepository = useInMemory ? inMemoryUserRepository : sqliteUserRepository

const usersApp = new OpenAPIHono()

// ユーザー一覧取得
usersApp.openapi(getUsersRoute, async (c) => {
  const { page = '1', limit = '20', status, search, sort = 'createdAt', order = 'desc' } = c.req.valid('query')

  const result = await userRepository.findAll({
    page: parseInt(page, 10),
    limit: parseInt(limit, 10),
    sort,
    order,
    status: status as UserStatus | undefined,
    search,
  })

  return c.json(result, 200)
})

// ユーザー作成
usersApp.openapi(createUserRoute, async (c) => {
  const body = c.req.valid('json')

  // メール重複チェック
  const existingUser = await userRepository.findByEmail(body.email)
  if (existingUser) {
    return c.json({
      code: 'CONFLICT',
      message: 'このメールアドレスは既に使用されています',
    }, 409)
  }

  const newUser = createUser({
    email: body.email,
    name: body.name,
    role: body.role,
  })

  await userRepository.save(newUser)
  return c.json(newUser, 201)
})

// ユーザー詳細取得
usersApp.openapi(getUserByIdRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const user = await userRepository.findById(userId)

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
  const user = await userRepository.findById(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  const updatedUser = updateUser(user, {
    email: body.email,
    name: body.name,
    status: body.status,
    profile: body.profile,
  })

  await userRepository.save(updatedUser)
  return c.json(updatedUser, 200)
})

// ユーザー更新（部分）
usersApp.openapi(patchUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const body = c.req.valid('json')
  const user = await userRepository.findById(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  const updatedUser = patchUser(user, {
    email: body.email,
    name: body.name,
    status: body.status,
    profile: body.profile,
  })

  await userRepository.save(updatedUser)
  return c.json(updatedUser, 200)
})

// ユーザー削除
usersApp.openapi(deleteUserRoute, async (c) => {
  const { userId } = c.req.valid('param')
  const user = await userRepository.findById(userId)

  if (!user) {
    return c.json({
      code: 'NOT_FOUND',
      message: '指定されたユーザーが見つかりません',
    }, 404)
  }

  await userRepository.delete(userId)
  return c.body(null, 204)
})

export default usersApp


