# CLAUDE.md

@AGENTS.md も参照。

## 概要

SeHub.JP: 技術者と IT 派遣・SES 会社のための業務プラットフォーム。運営者は SES 会社の経営者で、まず自社の業務(契約・稼働・精算・請求)の管理に使う内部ツールとして育て、軌道に乗ってから外部に開く方針。具体的な機能はこれから決める。

UI 文言・コミットメッセージは日本語。pnpm モノレポ(Node >= 22.12、pnpm 10)。

| パッケージ | 役割 | dev ポート |
| --- | --- | --- |
| `apps/www` (`@sehub/www`) | 主サイト。公開ページとログイン | 3000 |
| `apps/admin` (`@sehub/admin`) | 会社の管理者向けの管理画面(契約・稼働・精算・請求・メンバー) | 3001 |
| `apps/sysadmin` (`@sehub/sysadmin`) | 運営者(プラットフォームの管理人)専用の管理画面 | 3002 |
| `packages/ui` (`@sehub/ui`) | ui-sdk のテーマと、共有のスタイル付き部品 | – |
| `packages/auth` (`@sehub/auth`) | Supabase のクライアントと、サイト間の URL / 戻り先の検証 | – |

技術者向けのマイページ(mypage.sehub.jp)は、必要になったら `apps/mypage` として足す(`apps/admin` の骨組みを写す)。

## コマンド(ルートで実行)

- `pnpm dev`(全アプリ並列)、`dev:www` / `dev:admin` / `dev:sysadmin`(個別)
- `pnpm build`、`pnpm lint`、`pnpm typecheck`(各アプリで `next typegen` を流してから `tsc`)
- `pnpm db:start` / `db:status` / `db:reset` / `db:stop` でローカルの Supabase(Docker)を操作。手順は `supabase/README.md`。

## アーキテクチャのポイント

- **Next.js 16 / React 19 / Tailwind 4**。各アプリの AGENTS.md の通り、このバージョンは既知の Next.js と異なる。コードを書く前に `node_modules/next/dist/docs/` の該当ガイドを読むこと。`cacheComponents` と `partialPrefetching` を有効にしている。
- **共有パッケージはソース直参照**(ビルドなし)。`exports` は `./src/*` を指し、各アプリの `next.config.ts` で `transpilePackages: ["@sehub/ui", "@sehub/auth"]` が必要。新しいファイルを公開するときは該当 `package.json` の `exports` に足す。
- **スタイル**: `@sehub/ui/styles.css` が ui-sdk のテーマを読み込む。各アプリの `globals.css` で `@layer ui-sdk, theme, base, ui-sdk-theme, components, utilities;` の順序を宣言し(ui-sdk のテーマは `layer(ui-sdk-theme)` に入れてある。理由は `packages/ui/src/styles.css` のコメント: ポップアップなどを使うと ui-sdk が実行時に `@layer ui-sdk` の <style> を head の先頭へ足し、`ui-sdk` 層が一番下になるため)、Tailwind の色を `--ui-*` トークンに対応付ける。Tailwind が共有 UI を走査するよう `@source` に `packages/ui/src` を足してある。この層の順序を崩さない。
- **認証(Supabase)**: ログイン画面は www に置く(未実装)。admin は未ログインなら `loginUrl()` で www の `/login` へ送る。戻り先は `safeNext()` が自サイトのパスか `sehub.jp` 系ドメインだけに制限する(オープンリダイレクト対策)。本番では www と admin のセッション cookie を `.sehub.jp` に置いて共有する(`NEXT_PUBLIC_COOKIE_DOMAIN` で上書き)。**sysadmin はこれと別**(下の「sysadmin のログイン」)。
- **環境変数**: 各アプリの `.env.example` を参照。`NEXT_PUBLIC_*` は分割代入せず `process.env.X` と直接書く(ビルド時に埋め込まれるため)。サイト間 URL は `NEXT_PUBLIC_MAIN_URL` / `NEXT_PUBLIC_ADMIN_URL` / `NEXT_PUBLIC_SYSADMIN_URL`(`@sehub/auth/urls`)。service_role キーは置かない。
- admin と sysadmin は `robots.ts` で全面 noindex。

## 決めてあること(データモデルの方針)

- 個人事業主も法人も同じ「会社」として扱う。違いは種別、法人番号(法人のみ)、インボイス登録番号(任意)だけ。1 人が複数の会社(屋号)に属せる。
- 会社側の権限は、利用者の役割ではなく、会社ごとの所属(owner / admin / member)で決める。
- 運営者(sysadmin を使える人)は会社の所属とは別の概念として持つ。sysadmin は運営者だけが入れるようにする(判定は DB 側で行う。画面で隠すだけにしない)。

## 決めてあること(sysadmin のログイン)

- sysadmin は www / admin とは**別のログイン**にする。Supabase のユーザーは同じだが、sysadmin 専用のログイン画面(sysadmin 自身)を持ち、セッション cookie は `domain` を付けず sysadmin のホストだけに限る(別名にする)。他のサイトで XSS が出ても sysadmin のセッションに届かないようにするため。ログインはサーバー側(Server Action)で行う。
- 二段階認証(TOTP)を必須にする。セッションが `aal2` になるまで、認証用の画面以外は何も見せない。TOTP は 2 台に登録しておく。端末をなくしたら、データベースで MFA の因子を SQL で消して登録し直す(運営者が自分で行う)。**パスキーは sysadmin の二段階目には使わない**: Supabase の本番(ホスト版)が MFA の WebAuthn に未対応で(管理 API が "not currently supported" を返す)、第一因素のパスキーだと www の `/account` で誰でも(パスワードを知っていれば)自分のパスキーを足せてしまうため。パスキーは www のログイン用(第一因素)だけ。
- 運営者かどうかの判定は DB の `is_platform_admin()`(`platform_admins` に載っていて、かつ JWT の `aal` が `aal2`)。`user_metadata` は使わない。運営者の追加・削除は `platform_admin_add` / `platform_admin_remove`(運営者だけが呼べる)。最初の 1 人だけは SQL で手で入れる。画面に「運営者にする」入口は作らない。
- 運営者の操作は `audit_log` に残す(`platform_audit()`)。追記のみで、更新・削除はできない。
- sysadmin にはデプロイ側で IP 制限をかける(ホスティングの設定。アプリのコードでは守らない)。運営者は今は 1 人で、将来増える可能性がある。
- 金額(単価・請求)は会社の owner / admin だけが見られる。一般の所属員(技術者)には見せない。権限は DB の RLS で守る。
- 書き込みは `security definer` の関数(rpc)経由に限る。法人番号・登録番号は自己申告で、国税庁との照合は無い。

## Git

- コミットメッセージは日本語。ユーザーに頼まれるまでコミットしない。「提交」と言われたら commit + push、「只提交」のときだけ push しない。
