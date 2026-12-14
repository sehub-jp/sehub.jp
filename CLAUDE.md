# CLAUDE.md

@AGENTS.md も参照(UI は ui-sdk を使う、共有コンポーネントは `packages/ui`)。

## 概要

SeHub.JP の pnpm モノレポ(Node >= 22.12、pnpm 10)。UI 文言・コミットメッセージは日本語。

| パッケージ                      | 役割                                                                                       | dev ポート |
| ------------------------------- | ------------------------------------------------------------------------------------------ | ---------- |
| `apps/www` (`@sehub/www`)       | メインサイト(トップ、ログイン/登録、プライバシー・利用規約)                                | 3000       |
| `apps/doc` (`@sehub/doc`)       | ドキュメントサイト(Fumadocs + MDX、内容は `content/docs/*.mdx`)                            | 3001       |
| `apps/tool` (`@sehub/tool`)     | ツール集。一覧は `lib/tools.ts`(`ready: false` は「準備中」表示)                           | 3002       |
| `packages/ui` (`@sehub/ui`)     | 共有 UI(button, input, logo, theme-toggle, analytics, report-bug-link など)と `styles.css` | –          |
| `packages/auth` (`@sehub/auth`) | Supabase 認証(client / urls / actions / auth-button)                                       | –          |

## コマンド(ルートで実行)

- `pnpm dev` 全サイト並列 / `pnpm dev:www` `dev:doc` `dev:tool` 個別
- `pnpm build`、`pnpm lint`(lint は www / tool のみ ESLint)
- テストは未整備。`apps/doc` は `postinstall` で `fumadocs-mdx` が `.source/` を生成する(生成物)。

## アーキテクチャのポイント

- **Next.js 16.5 / React 19 / Tailwind 4**。各 app の AGENTS.md の通り、このバージョンは既知の Next.js と異なる。コードを書く前に `node_modules/next/dist/docs/` の該当ガイドを読むこと。www は `cacheComponents` と `partialPrefetching` を有効にしている。
- **共有パッケージはソース直参照**(ビルドなし)。`exports` は `./src/*.ts(x)` を指し、各 app の `next.config` で `transpilePackages: ["@sehub/ui", "@sehub/auth"]` が必要。新しいファイルを公開するときは該当 `package.json` の `exports` に追加する。
- **スタイル**: `@sehub/ui/styles.css` が ui-sdk のテーマを読み込む。app の `globals.css` で `@layer theme, base, ui-sdk, components, utilities;` の順序を宣言し、Tailwind の色は `--ui-*` トークンに対応付ける(ライト/ダークは `data-color-scheme` で切替)。Tailwind が共有 UI を走査するよう `@source` に `packages/ui/src` を追加している。
- **認証(Supabase)**: ログイン UI は www のみ。doc / tool は `loginUrl()` で www の `/login` へ誘導する。フロー: ログイン/登録 → 外部/確認メール → www `/auth/callback`(クライアント側でセッション確立)→ `next` へ遷移。`safeNext()` が戻り先を自サイトのパスか `sehub.jp` 系ドメインに制限する(オープンリダイレクト対策、変更時は注意)。本番ではセッション cookie を `.sehub.jp` に置いて 3 サイトで共有する(`NEXT_PUBLIC_COOKIE_DOMAIN` で上書き)。
- **環境変数**: 各 app の `.env.example` を参照。`NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` が未設定なら `authEnabled` が false になり認証 UI は出ない。`NEXT_PUBLIC_*` は分割代入せず `process.env.X` と直接書く(ビルド時埋め込みのため)。サイト間 URL は `NEXT_PUBLIC_MAIN_URL` / `NEXT_PUBLIC_DOC_URL` / `NEXT_PUBLIC_TOOL_URL` / `NEXT_PUBLIC_SITE_URL`(各 `site.ts`、`@sehub/auth/urls`)。service_role キーは置かない。
- 各 app に `robots.ts` / `sitemap.ts` がある。ページや URL を追加したら sitemap も更新する。
- `brand/` はロゴ素材。バグ報告は GitHub Issues のテンプレート(`.github/ISSUE_TEMPLATE/bug_report.yml`)に、共通フッター `@sehub/ui/site-footer`(3 サイトで共用。テーマ切替は呼び出し側から渡す)の `report-bug-link` から誘導する。

## 新規追加の目安

- 新しいツール: `apps/tool/lib/tools.ts` にエントリを追加し、ページを実装したら `ready: true` にする。
- 新しいドキュメント: `apps/doc/content/docs/` に MDX を追加。
- 複数サイトで使うスタイル付き部品: `packages/ui` に置く。

## Git

- コミットメッセージは日本語。
