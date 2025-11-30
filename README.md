## セットアップ

```sh
# 依存関係をインストール
bun install

# 環境変数を設定
cp .env.example .env

# 起動
bun run dev
```

http://localhost:3000 を開く

## データストア

デフォルトでは SQLite をデータストアとして使用します。環境変数で切り替えが可能です。

### SQLite モード（デフォルト）

```sh
bun run dev
```

データベースファイル `data.db` が自動的に作成されます。

### データベースファイルのパスを指定

```sh
DATABASE_PATH=./my-app.db bun run dev
```

### インメモリモード

サーバー再起動でデータがリセットされます。テスト用途に便利です。

```sh
DATABASE_TYPE=memory bun run dev
```

### PostgreSQL モード

PostgreSQL を使用する場合は、ORM を選択して起動します。

```sh
# Drizzle ORM を使用
DATABASE_URL=postgresql://localhost:5432/hono_example pnpm dev:drizzle

# sqlc (生SQL) を使用
DATABASE_URL=postgresql://localhost:5432/hono_example pnpm dev:sqlc
```

#### PostgreSQL のセットアップ

```sh
# DBを作成してスキーマを適用
createdb hono_example
psql hono_example < db/schema.sql

# または Docker で起動
docker run -d --name hono-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=hono_example \
  -p 5432:5432 \
  postgres:16-alpine
```

## テスト

### 基本テスト（インメモリ/SQLite）

```sh
pnpm test
```

### PostgreSQL テスト

PostgreSQL テストを実行するには、事前にテスト用 DB をセットアップします。

```sh
# テスト用 DB をセットアップ
createdb hono_example_test
psql hono_example_test < db/schema.sql

# または Docker を使用
docker run -d --name hono-postgres-test \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=hono_example_test \
  -p 5432:5432 \
  postgres:16-alpine

# スキーマを適用
PGPASSWORD=postgres psql -h localhost -U postgres -d hono_example_test -f db/schema.sql
```

テストを実行：

```sh
# Drizzle のテストのみ
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/hono_example_test pnpm test:drizzle

# sqlc のテストのみ
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/hono_example_test pnpm test:sqlc

# PostgreSQL テスト全て
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/hono_example_test pnpm test:pg

# 全テスト（PostgreSQL 含む）
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/hono_example_test pnpm test
```

> **Note**: `DATABASE_URL` が設定されていない場合、PostgreSQL テストは自動的にスキップされます。

## 環境変数

`.env.example` をコピーして `.env` を作成し、必要に応じて編集してください。

```sh
cp .env.example .env
```

| 変数名 | 説明 | デフォルト |
|--------|------|----------|
| `PORT` | サーバーポート | `3000` |
| `ORM_TYPE` | `memory`, `sqlite`, `drizzle`, `sqlc` | `memory` |
| `DATABASE_PATH` | SQLite ファイルのパス | `data.db` |
| `DATABASE_URL` | PostgreSQL 接続文字列 | - |

> **Note**: Bun は `.env` ファイルを自動的に読み込みます。
