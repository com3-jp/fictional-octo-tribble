import type { User, UserStatus } from './user'

// ===================
// クエリパラメータ
// ===================

export interface FindUsersParams {
  page: number
  limit: number
  sort: string
  order: 'asc' | 'desc'
  status?: UserStatus
  search?: string
}

export interface PaginatedResult<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
    hasNext: boolean
    hasPrev: boolean
  }
}

// ===================
// リポジトリインターフェース
// ===================

export interface UserRepository {
  findAll(params: FindUsersParams): Promise<PaginatedResult<User>>
  findById(id: string): Promise<User | null>
  findByEmail(email: string): Promise<User | null>
  save(user: User): Promise<void>
  delete(id: string): Promise<void>
}


