import { io } from "next/cache";
import { cookies } from "next/headers";
import { createServerSupabase, sharedCookieOptions } from "@sehub/auth/server";

/**
 * Server Component / Server Action 用の Supabase クライアント(リクエストごとに作る)。
 * セッション cookie は www と共有するもの(`sharedCookieOptions`)。
 */
export async function getSupabase() {
  const store = await cookies();
  // cookies() のあとに現在時刻を読むので、先に io() で「ここから先はリクエスト時に実行」と宣言する
  // (Cache Components のプリレンダー検証で "unstable value Date.now()" にならないように)。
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
    sharedCookieOptions,
  );
}
