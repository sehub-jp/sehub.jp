# sehub.jp

日本語 | [简体中文](README.zh-CN.md)

SeHub.JP — メインサイト、ドキュメントサイト、ツールサイトをまとめたモノレポ(pnpm workspace)です。

| アプリ | ディレクトリ | ドメイン | 技術 | 開発ポート |
| --- | --- | --- | --- | --- |
| メインサイト | `apps/www` | sehub.jp | Next.js | 3000 |
| ドキュメントサイト | `apps/doc` | doc.sehub.jp | Next.js + [Fumadocs](https://fumadocs.dev) | 3001 |
| ツールサイト | `apps/tool` | tool.sehub.jp | Next.js | 3002 |

共通 UI は `packages/ui`(`@sehub/ui`)にあり、[`@ui-sdk/react`](https://ui-sdk.dev) をベースにしています。
スタイルは `@ui-sdk/core` 付属のデフォルトテーマ(`layer.css` + `web.css`)を使用します。

## 開発

Node.js 22.12 以上と pnpm 10 が必要です。

```bash
pnpm install
pnpm dev          # 3 つのサイトを同時に起動
pnpm dev:www      # メインサイトのみ
pnpm dev:doc      # ドキュメントサイトのみ
pnpm dev:tool     # ツールサイトのみ
pnpm build        # すべてビルド
pnpm lint
```

## ディレクトリ構成

```text
apps/
  www/    メインサイト
  doc/    ドキュメントサイト(コンテンツは content/docs/ の MDX)
  tool/   ツールサイト(ツール一覧は lib/tools.ts)
packages/
  ui/     @sehub/ui:@ui-sdk/react のラッパーとデフォルトテーマ
```

## 規約

- **スタイルのレイヤー順:** `www` と `tool` の `globals.css` の先頭で
  `@layer theme, base, ui-sdk, components, utilities;` を宣言し、Tailwind の preflight が
  ui-sdk のテーマを上書きしないようにしています(Tailwind のユーティリティクラスは上書き可能)。
  `@sehub/ui/styles.css` は `@import "tailwindcss"` より前に読み込む必要があります。
- **コンポーネントの追加:** まず `node_modules/@ui-sdk/react/docs/llms.txt` を読み、
  必要なものを `packages/ui` から公開します。ui-sdk は現在 beta のため、
  バージョンは `0.1.0-beta.24` に固定しており、更新は手動で行います。
- **`cacheComponents`:** `www` と `tool` で有効にしているため、プリレンダリング中に
  `new Date()` などの不安定な値は使えません。
- **ツールの追加:** `apps/tool/lib/tools.ts` にエントリを追加し、完成したら `ready` を
  `true` にすると、カードが `/<slug>` へリンクします。
- **外部リンク:** メインサイトは環境変数 `NEXT_PUBLIC_DOC_URL`、`NEXT_PUBLIC_TOOL_URL` で
  ドキュメントサイトとツールサイトを指します(デフォルトは本番ドメイン)。

## ライセンス

[MIT](LICENSE)
