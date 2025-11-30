// ===================
// 値オブジェクト
// ===================

export type UserStatus = 'active' | 'inactive' | 'pending'
export type UserRole = 'admin' | 'user' | 'guest'

export interface UserProfile {
  avatar: string | null
  bio: string | null
  website: string | null
}

// ===================
// エンティティ
// ===================

export interface User {
  id: string
  email: string
  name: string
  status: UserStatus
  role: UserRole
  profile: UserProfile | undefined
  createdAt: string
  updatedAt: string
}

// ===================
// ファクトリ
// ===================

export interface CreateUserParams {
  email: string
  name: string
  role?: UserRole
}

export function createUser(params: CreateUserParams): User {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    email: params.email,
    name: params.name,
    status: 'pending',
    role: params.role ?? 'user',
    profile: { avatar: null, bio: null, website: null },
    createdAt: now,
    updatedAt: now,
  }
}

// ===================
// 更新ヘルパー
// ===================

export interface UpdateUserParams {
  email: string
  name: string
  status?: UserStatus
  profile?: UserProfile
}

export interface PatchUserParams {
  email?: string
  name?: string
  status?: UserStatus
  profile?: Partial<UserProfile>
}

export function updateUser(user: User, params: UpdateUserParams): User {
  return {
    ...user,
    email: params.email,
    name: params.name,
    status: params.status ?? user.status,
    profile: params.profile ?? user.profile,
    updatedAt: new Date().toISOString(),
  }
}

export function patchUser(user: User, params: PatchUserParams): User {
  return {
    ...user,
    ...(params.email && { email: params.email }),
    ...(params.name && { name: params.name }),
    ...(params.status && { status: params.status }),
    ...(params.profile && { profile: { ...user.profile, ...params.profile } }),
    updatedAt: new Date().toISOString(),
  }
}

