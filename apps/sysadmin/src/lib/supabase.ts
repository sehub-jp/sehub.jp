import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerSupabase, sysadminCookieOptions } from "@sehub/auth/server";

/**
 * Server Component / Server Action 用の Supabase クライアント(リクエストごとに作る)。
 * セッション cookie は sysadmin 専用(`sysadminCookieOptions`)。
 */
export async function getSupabase() {
  const store = await cookies();
  // Supabase のクライアントは、作るときに現在時刻(Date.now)を読んでセッションの期限を調べる。
  // Cache Components では、cookies() のあとに時刻を読むなら、先に io() で「ここから先はリクエスト時に実行」と宣言する必要がある
  // (しないと、プリレンダーの検証で "unstable value Date.now()" のエラーになる)。
  await io();
  return createServerSupabase(
    {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Server Component からは cookie を書けない。トークンの更新は proxy が先に済ませている。
        }
      },
    },
    sysadminCookieOptions,
  );
}
