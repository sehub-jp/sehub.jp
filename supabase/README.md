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

## 本番

本物の Supabase プロジェクトへの適用(`supabase db push`)は、内容を確認してから手で行う。このリポジトリからは自動では適用しない。
