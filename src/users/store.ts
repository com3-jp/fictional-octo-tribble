import type { User } from './schemas'

// デモ用データストア
export const users: Map<string, User> = new Map([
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

