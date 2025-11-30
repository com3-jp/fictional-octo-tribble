import type {
  User,
  UserRepository,
  FindUsersParams,
  PaginatedResult,
} from '../../domain/users'

// ===================
// インメモリデータストア
// ===================

const users: Map<string, User> = new Map([
  ['550e8400-e29b-41d4-a716-446655440000', {
    id: '550e8400-e29b-41d4-a716-446655440000',
    email: 'user@example.com',
    name: '山田太郎',
    status: 'active',
    role: 'user',
    profile: { avatar: null, bio: 'ソフトウェアエンジニアです', website: 'https://example.com' },
    createdAt: '2024-01-15T09:30:00Z',
    updatedAt: '2024-01-20T14:45:00Z',
  }],
  ['550e8400-e29b-41d4-a716-446655440001', {
    id: '550e8400-e29b-41d4-a716-446655440001',
    email: 'admin@example.com',
    name: '管理者',
    status: 'active',
    role: 'admin',
    profile: { avatar: null, bio: 'システム管理者', website: null },
    createdAt: '2024-01-10T08:00:00Z',
    updatedAt: '2024-01-10T08:00:00Z',
  }],
])

// ===================
// リポジトリ実装
// ===================

export class InMemoryUserRepository implements UserRepository {
  async findAll(params: FindUsersParams): Promise<PaginatedResult<User>> {
    let filteredUsers = Array.from(users.values())

    // フィルタリング
    if (params.status) {
      filteredUsers = filteredUsers.filter(u => u.status === params.status)
    }
    if (params.search) {
      const searchLower = params.search.toLowerCase()
      filteredUsers = filteredUsers.filter(u =>
        u.name.toLowerCase().includes(searchLower) ||
        u.email.toLowerCase().includes(searchLower)
      )
    }

    // ソート
    filteredUsers.sort((a, b) => {
      const aVal = a[params.sort as keyof User] ?? ''
      const bVal = b[params.sort as keyof User] ?? ''
      if (params.order === 'asc') {
        return aVal < bVal ? -1 : aVal > bVal ? 1 : 0
      }
      return aVal > bVal ? -1 : aVal < bVal ? 1 : 0
    })

    // ページネーション
    const total = filteredUsers.length
    const totalPages = Math.ceil(total / params.limit)
    const start = (params.page - 1) * params.limit
    const paginatedUsers = filteredUsers.slice(start, start + params.limit)

    return {
      data: paginatedUsers,
      pagination: {
        page: params.page,
        limit: params.limit,
        total,
        totalPages,
        hasNext: params.page < totalPages,
        hasPrev: params.page > 1,
      },
    }
  }

  async findById(id: string): Promise<User | null> {
    return users.get(id) ?? null
  }

  async findByEmail(email: string): Promise<User | null> {
    return Array.from(users.values()).find(u => u.email === email) ?? null
  }

  async save(user: User): Promise<void> {
    users.set(user.id, user)
  }

  async delete(id: string): Promise<void> {
    users.delete(id)
  }
}

// シングルトンインスタンス
export const inMemoryUserRepository = new InMemoryUserRepository()

// デフォルトリポジトリのエクスポート（後方互換性のため）
export { inMemoryUserRepository as userRepository }


