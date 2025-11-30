import { Database } from "bun:sqlite";

// ===================
// データベース接続
// ===================

const DB_PATH = process.env.DATABASE_PATH ?? "data.db";

export const db = new Database(DB_PATH, { create: true });

// WALモードを有効化（パフォーマンス向上）
db.exec("PRAGMA journal_mode = WAL");
db.exec("PRAGMA foreign_keys = ON");

// ===================
// スキーマ定義
// ===================

export function initializeDatabase() {
	// Users テーブル
	db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      role TEXT NOT NULL DEFAULT 'user',
      avatar TEXT,
      bio TEXT,
      website TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

	// Posts テーブル
	db.exec(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      author_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      published_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

	// Tags テーブル (多対多の関係)
	db.exec(`
    CREATE TABLE IF NOT EXISTS post_tags (
      post_id TEXT NOT NULL,
      tag TEXT NOT NULL,
      PRIMARY KEY (post_id, tag),
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )
  `);

	// Comments テーブル
	db.exec(`
    CREATE TABLE IF NOT EXISTS comments (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      author_id TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

	// インデックス作成
	db.exec(`CREATE INDEX IF NOT EXISTS idx_posts_author_id ON posts(author_id)`);
	db.exec(`CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status)`);
	db.exec(
		`CREATE INDEX IF NOT EXISTS idx_posts_published_at ON posts(published_at)`,
	);
	db.exec(
		`CREATE INDEX IF NOT EXISTS idx_comments_post_id ON comments(post_id)`,
	);
	db.exec(`CREATE INDEX IF NOT EXISTS idx_post_tags_tag ON post_tags(tag)`);
}

// ===================
// 初期データ投入
// ===================

export function seedDatabase() {
	const userCount = db.query("SELECT COUNT(*) as count FROM users").get() as {
		count: number;
	};

	if (userCount.count === 0) {
		// ユーザーの初期データ
		db.exec(`
      INSERT INTO users (id, email, name, status, role, bio, website, created_at, updated_at) VALUES
      ('550e8400-e29b-41d4-a716-446655440000', 'user@example.com', '山田太郎', 'active', 'user', 'ソフトウェアエンジニアです', 'https://example.com', '2024-01-15T09:30:00Z', '2024-01-20T14:45:00Z'),
      ('550e8400-e29b-41d4-a716-446655440001', 'admin@example.com', '管理者', 'active', 'admin', 'システム管理者', NULL, '2024-01-10T08:00:00Z', '2024-01-10T08:00:00Z')
    `);

		// 投稿の初期データ
		db.exec(`
      INSERT INTO posts (id, title, content, author_id, status, published_at, created_at, updated_at) VALUES
      ('660e8400-e29b-41d4-a716-446655440001', 'OpenAPIの使い方', 'OpenAPIは、REST APIを記述するための標準仕様です。この記事ではその基本的な使い方を解説します。', '550e8400-e29b-41d4-a716-446655440000', 'published', '2024-01-15T10:00:00Z', '2024-01-14T09:00:00Z', '2024-01-15T10:00:00Z'),
      ('660e8400-e29b-41d4-a716-446655440002', 'Honoフレームワーク入門', 'Honoは軽量で高速なWebフレームワークです。この記事では導入方法を説明します。', '550e8400-e29b-41d4-a716-446655440000', 'published', '2024-01-20T14:00:00Z', '2024-01-19T11:00:00Z', '2024-01-20T14:00:00Z'),
      ('660e8400-e29b-41d4-a716-446655440003', '下書き記事', 'これは下書きの記事です。', '550e8400-e29b-41d4-a716-446655440001', 'draft', NULL, '2024-01-25T08:00:00Z', '2024-01-25T08:00:00Z')
    `);

		// タグの初期データ
		db.exec(`
      INSERT INTO post_tags (post_id, tag) VALUES
      ('660e8400-e29b-41d4-a716-446655440001', 'API'),
      ('660e8400-e29b-41d4-a716-446655440001', 'OpenAPI'),
      ('660e8400-e29b-41d4-a716-446655440001', 'REST'),
      ('660e8400-e29b-41d4-a716-446655440002', 'Hono'),
      ('660e8400-e29b-41d4-a716-446655440002', 'TypeScript'),
      ('660e8400-e29b-41d4-a716-446655440002', 'Web')
    `);

		// コメントの初期データ
		db.exec(`
      INSERT INTO comments (id, post_id, author_id, content, created_at, updated_at) VALUES
      ('770e8400-e29b-41d4-a716-446655440001', '660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440001', 'とても参考になりました！', '2024-01-16T10:00:00Z', '2024-01-16T10:00:00Z'),
      ('770e8400-e29b-41d4-a716-446655440002', '660e8400-e29b-41d4-a716-446655440001', '550e8400-e29b-41d4-a716-446655440000', 'ありがとうございます！', '2024-01-16T11:00:00Z', '2024-01-16T11:00:00Z')
    `);
	}
}

// アプリケーション起動時に実行
initializeDatabase();
seedDatabase();
