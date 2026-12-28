# sehub.jp

技術者と IT 派遣・SES 会社のための業務プラットフォーム(準備中)。

| アプリ | 内容 | 本番 | 開発 |
| --- | --- | --- | --- |
| `apps/www` | 主サイト(公開ページ、ログイン) | sehub.jp | http://localhost:3000 |
| `apps/admin` | 会社の管理者向けの管理画面 | admin.sehub.jp | http://localhost:3001 |
| `apps/sysadmin` | 運営者向けの管理画面 | sysadmin.sehub.jp | http://localhost:3002 |

共有パッケージ: `packages/ui`(ui-sdk のテーマ)、`packages/auth`(Supabase の接続と URL)。

## 開発

必要なもの: Node.js 22.12 以上、pnpm 10、Docker(ローカルのデータベース用)。

```bash
pnpm install
pnpm dev            # 3 つのアプリを同時に起動(個別: dev:www / dev:admin / dev:sysadmin)
```

データベース(Supabase)をローカルで動かす手順は [supabase/README.md](supabase/README.md) を参照。

| コマンド | 内容 |
| --- | --- |
| `pnpm dev` / `build` | 全アプリの開発サーバー / ビルド |
| `pnpm lint` / `typecheck` | ESLint / 型チェック(全アプリ) |
| `pnpm db:start` / `db:status` / `db:reset` / `db:stop` | ローカルの Supabase を操作 |
