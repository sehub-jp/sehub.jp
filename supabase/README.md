# supabase

- `config.jsonc` — ローカル環境(Docker)の設定。ポートは既定のまま。
- `migrations/` — データベースの変更(時刻順に適用)。
- `tests/database/` — pgTAP のテスト。`pnpm db:test` で流す(ローカルの Supabase を起動しておく)。
- `seed.sql` — `pnpm db:reset` のたびに、移行の後で流れる初期データ(今は空)。

## ローカルで開発する

Docker を起動しておく。初回はイメージの取得に数分かかる。

```bash
pnpm db:start     # Postgres・認証・API・管理画面・メール受信箱を起動
pnpm db:status    # 接続情報を表示
```

`db:status` に出る API の URL と anon キーを、各アプリ(`apps/www` `apps/admin` `apps/sysadmin`)の `.env.local` に書く(`.env.example` を参照)。

```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=<db:status に出た値>
```

| 用途 | URL |
| --- | --- |
| API | http://127.0.0.1:54321 |
| 管理画面(Studio) | http://127.0.0.1:54323 |
| メール受信箱 | http://127.0.0.1:54324 |

- アプリは `localhost` で開く(`127.0.0.1` で開くと cookie が別扱いになる)。localhost では cookie がポート違いでも共有されるので、www(3000)で入れば admin(3001)でもログイン済みになる。
- 登録の確認メールは受信箱に届く。
- 起動済みのローカル DB に新しい移行だけを足すときは `pnpm exec supabase migration up`(データは消えない)。
- `pnpm db:reset` でデータベースを空にして、移行 → `seed.sql` の順に流し直す。`pnpm db:stop` で止める。
- Google / GitHub ログインは既定では無効。試すときは `config.jsonc` の `auth.external` を有効にして、`supabase/.env.local` に各サービスのシークレットを書く。

## 本番公開(本番の Supabase へ)

**Vercel は SQL を実行しない。** Vercel が載せるのは 3 つの Next.js アプリだけで、データベースは Supabase のクラウドにある。`migrations/` のファイルは、本番のプロジェクトに `db push` したときだけ反映される。

本番へは**手で**適用する。理由は 3 つ。

- データベースの変更は戻せない(間違えたら、直す移行をもう 1 つ書く)。
- 移行を Vercel のビルドに入れると、プレビュー用のデプロイのたびに本番のデータベースを変えてしまう。
- このリポジトリは公開なので、本番の認証情報を CI に置くなら、fork からの PR では動かないように慎重にする(必要になったら、`main` に入ったときだけ動かす)。

### 移行を適用する

```bash
pnpm exec supabase login                        # 初回のみ。ブラウザで認可する
pnpm exec supabase link --project-ref <プロジェクト ID>   # 初回のみ。データベースのパスワードを聞かれる
pnpm db:test                                     # ローカルでテストを通す
pnpm exec supabase db push --dry-run             # 適用される移行を確認する(実行はしない)
pnpm exec supabase db push                       # 適用する
```

`db push` は、まだ適用していない移行だけを時刻順に流し、本番に「適用済み」と記録する。同じ移行が 2 度流れることはない。

- 本番の SQL エディタで表の構造を変えない。移行の記録に残らず、次の `db push` と食い違う。
- 変更は、まず移行 → そのあとにコードをデプロイ、の順にする。移行は前の版のコードでも動くようにする(列は先に足し、古い列は後で消す)。そうすると、移行からデプロイまでの間も本番が壊れない。

### 初めて公開するときにやること

1. Supabase で本番のプロジェクトを作る(リージョンは東京)。
2. 上の手順で移行を適用する。
3. **認証の設定は、コンソールで手で行う。** `config.jsonc` はローカル専用で、移行には含まれない。
   - 二段階認証(TOTP)を有効にする(初期値で有効)。復旧コード(recovery codes)を使うかは未確認。
   - パスキー(www のログイン用)を有効にする(Authentication → Passkeys)。`rp_id` は **`sehub.jp`**(あとから変えると、登録済みのパスキーが全部使えなくなる)、`rp_origins` は `https://sehub.jp`、`https://admin.sehub.jp`、`https://sysadmin.sehub.jp`(https で、末尾に `/` を付けない。主サイトを `www.sehub.jp` にするならそれも)。
   - **MFA の WebAuthn は使わない**: 本番(ホスト版)は未対応で、管理 API で有効にしようとすると 422 "Enabling of MFA with WebAuthn not currently supported" になる(確認済み)。sysadmin の二段階目は TOTP。
   - サイトの URL(Site URL)を `https://sehub.jp` にし、許可するリダイレクト先(Redirect URLs)に `https://sehub.jp/**`(確認メールの戻り先 `/auth/confirmed` と、パスワード再設定の戻り先 `/auth/reset` を含む)、`https://admin.sehub.jp/**`、`https://sysadmin.sehub.jp/**` を入れる。入っていないと、確認メールのリンクが Site URL に戻されてしまう。
   - **パスワード再設定のメールのテンプレートを差し替える**(Authentication → Emails → Templates → Reset Password)。Supabase の既定のリンクは、再設定を頼んだのと同じブラウザで開かないと使えない(別の端末・メールアプリの内蔵ブラウザでは「このリンクは使えません」になる)。次のリンクにすると、どの端末でも使え、メールの安全確認(リンクの先読み)でもトークンを使い切らない:
     ```html
     <h2>パスワードの再設定</h2>
     <p>次のリンクから、新しいパスワードを設定してください。</p>
     <p><a href="{{ .SiteURL }}/auth/reset?token_hash={{ .TokenHash }}&type=recovery">パスワードを再設定する</a></p>
     <p>心当たりがないときは、このメールを無視してください。</p>
     ```
     `/auth/reset` は、この形のリンクと、既定の形(`?code=`)の両方を受け付ける。ローカル(Mailpit)は既定の形のまま。
   - パスワードの最小の長さを 8 にする(Authentication → Sign In / Providers → Email。ローカルは config.jsonc で 8)。
   - 登録時のメール確認を有効にする。
   - 自前のメール送信(SMTP)を設定する(内蔵のメールは送れる数が少なく、すぐ「試行が多すぎます」になる)。Resend を使う手順:
     1. Resend でドメインを追加する。本体のメールと分けるため、サブドメイン(例: `mail.sehub.jp`)にする。
     2. Resend が示す DNS レコード(SPF、DKIM など)を、DNS に追加する。Resend の画面で Verified になるまで待つ。
     3. Resend で API キーを作る(権限は Sending access、ドメインは上のもの)。キーは 1 回しか表示されない。**リポジトリには置かない。**
     4. Supabase の Authentication → Emails → SMTP Settings で「Enable custom SMTP」をオンにし、次を入れる。
        - Sender email: `noreply@mail.sehub.jp`(上のドメインのアドレス)、Sender name: `SeHub.JP`
        - Host: `smtp.resend.com`、Port: `465`(587 でもよい)
        - Username: `resend`、Password: 上の API キー
     5. 保存したあと、新規登録かパスワード再設定を 1 通試し、届くこと・迷惑メールに入らないことを確かめる。
     - ホスト名・ポート・ユーザー名は Resend の公式ドキュメントで最新の値を確かめること。
     - SMTP を設定すると、メールの送信数の上限は Supabase の Authentication → Rate Limits で変えられる(既定は低い)。
   - `supabase config push` でローカルの設定を本番に反映することもできるが、本番の既存の設定を上書きするので、内容を確かめるまで使わない。
4. Vercel の各アプリに環境変数を設定する。
   - `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`(本番の公開用キー)
   - `NEXT_PUBLIC_MAIN_URL`、`NEXT_PUBLIC_ADMIN_URL`、`NEXT_PUBLIC_SYSADMIN_URL`
   - `apps/www` と `apps/admin`: `NTA_APP_ID`(サーバー側だけ。`NEXT_PUBLIC_` を付けない。admin は会社を作るときの「国税庁のデータから探す」で使う。未設定でも手入力で作れる)
   - `service_role` キーはどこにも置かない。
5. 最初の運営者を 1 人入れる(1 回だけの手作業。移行には入れない)。
   1. コンソールの Authentication で自分のユーザーを作り、メールを確認済みにする。
   2. SQL エディタで次を流す。
      ```sql
      insert into public.platform_admins (user_id, note)
      select id, 'owner' from auth.users where email = 'あなたのメールアドレス';
      ```
   3. sysadmin にログインして、認証アプリを 2 台登録する。
   - 認証アプリの端末をなくしたとき: SQL エディタで `delete from auth.mfa_factors where user_id = (select id from auth.users where email = '…');` を流し、ログインし直して登録し直す。
6. sysadmin に IP 制限をかける(Vercel のファイアウォールか、手前に Cloudflare Access を置く)。アプリのコードでは守らない。
