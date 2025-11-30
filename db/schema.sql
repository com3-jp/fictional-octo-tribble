-- ===================
-- PostgreSQL Database Schema
-- ===================

-- 拡張機能
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===================
-- ENUM Types
-- ===================

CREATE TYPE user_status AS ENUM ('active', 'inactive', 'pending');
CREATE TYPE user_role AS ENUM ('admin', 'user', 'guest');
CREATE TYPE post_status AS ENUM ('draft', 'published', 'archived');

-- ===================
-- Users Table
-- ===================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    status user_status NOT NULL DEFAULT 'pending',
    role user_role NOT NULL DEFAULT 'user',
    profile JSONB DEFAULT '{"avatar": null, "bio": null, "website": null}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- インデックス
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_created_at ON users(created_at);

-- ===================
-- Posts Table
-- ===================

CREATE TABLE posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status post_status NOT NULL DEFAULT 'draft',
    tags TEXT[] DEFAULT '{}',
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- インデックス
CREATE INDEX idx_posts_author_id ON posts(author_id);
CREATE INDEX idx_posts_status ON posts(status);
CREATE INDEX idx_posts_tags ON posts USING GIN(tags);
CREATE INDEX idx_posts_published_at ON posts(published_at);
CREATE INDEX idx_posts_created_at ON posts(created_at);

-- ===================
-- Comments Table
-- ===================

CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    post_id UUID NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    author_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- インデックス
CREATE INDEX idx_comments_post_id ON comments(post_id);
CREATE INDEX idx_comments_author_id ON comments(author_id);
CREATE INDEX idx_comments_created_at ON comments(created_at);

-- ===================
-- updated_at 自動更新トリガー
-- ===================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_posts_updated_at
    BEFORE UPDATE ON posts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at
    BEFORE UPDATE ON comments
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ===================
-- 初期データ（開発用）
-- ===================

INSERT INTO users (id, email, name, status, role, profile) VALUES
    ('550e8400-e29b-41d4-a716-446655440000', 'user@example.com', '山田太郎', 'active', 'user', 
     '{"avatar": null, "bio": "ソフトウェアエンジニアです", "website": "https://example.com"}'::jsonb),
    ('550e8400-e29b-41d4-a716-446655440001', 'admin@example.com', '管理者', 'active', 'admin', 
     '{"avatar": null, "bio": "システム管理者", "website": null}'::jsonb);

INSERT INTO posts (id, title, content, author_id, status, tags, published_at, created_at, updated_at) VALUES
    ('660e8400-e29b-41d4-a716-446655440001', 'OpenAPIの使い方', 
     'OpenAPIは、REST APIを記述するための標準仕様です。この記事ではその基本的な使い方を解説します。',
     '550e8400-e29b-41d4-a716-446655440000', 'published', 
     ARRAY['API', 'OpenAPI', 'REST'],
     '2024-01-15T10:00:00Z', '2024-01-14T09:00:00Z', '2024-01-15T10:00:00Z'),
    ('660e8400-e29b-41d4-a716-446655440002', 'Honoフレームワーク入門',
     'Honoは軽量で高速なWebフレームワークです。この記事では導入方法を説明します。',
     '550e8400-e29b-41d4-a716-446655440000', 'published',
     ARRAY['Hono', 'TypeScript', 'Web'],
     '2024-01-20T14:00:00Z', '2024-01-19T11:00:00Z', '2024-01-20T14:00:00Z'),
    ('660e8400-e29b-41d4-a716-446655440003', '下書き記事',
     'これは下書きの記事です。',
     '550e8400-e29b-41d4-a716-446655440001', 'draft',
     ARRAY[]::TEXT[],
     NULL, '2024-01-25T08:00:00Z', '2024-01-25T08:00:00Z');

INSERT INTO comments (id, post_id, author_id, content, created_at, updated_at) VALUES
    ('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001',
     '550e8400-e29b-41d4-a716-446655440001', 'とても参考になりました！',
     '2024-01-16T10:00:00Z', '2024-01-16T10:00:00Z'),
    ('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440001',
     '550e8400-e29b-41d4-a716-446655440000', 'ありがとうございます！',
     '2024-01-16T11:00:00Z', '2024-01-16T11:00:00Z');

