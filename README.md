To install dependencies:
```sh
bun install
```

To run:
```sh
bun run dev
```

open http://localhost:3000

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

## 環境変数

| 変数名 | 説明 | デフォルト |
|--------|------|----------|
| `DATABASE_TYPE` | `memory` を指定するとインメモリモード | `sqlite` |
| `DATABASE_PATH` | SQLite ファイルのパス | `data.db` |
