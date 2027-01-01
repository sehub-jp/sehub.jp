// サーバー側(Server Component / Server Action / proxy)用の Supabase クライアント。
// ブラウザには出さない。URL とキーは NEXT_PUBLIC_*(公開してよい値)。service_role キーはここでは扱わない。
import { createServerClient, type CookieOptionsWithName } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

const isProd = process.env.NODE_ENV === "production";

export type CookieToSet = { name: string; value: string; options: CookieOptionsWithName };

/** cookie の読み書きの口。Next の `cookies()` や、proxy のリクエスト / レスポンスに合わせて渡す。 */
export type CookieAdapter = {
  getAll(): { name: string; value: string }[];
  /** `headers` は認証 cookie を返すときに付けるキャッシュ禁止のヘッダー。レスポンスに付けられるなら付ける。 */
  setAll(cookies: CookieToSet[], headers: Record<string, string>): void;
};

/**
 * sysadmin 用のセッション cookie の設定。
 *  - `domain` を付けない。cookie はこのホスト(sysadmin)だけに送られ、www / admin とは共有しない。
 *  - 名前を変える。localhost ではポートが違っても cookie が共有されるので、www / admin の cookie とぶつからないように。
 *  - JavaScript から読めない(httpOnly)。ログインは全てサーバー側で行うので、ブラウザ側のクライアントは使わない。
 *  - `sameSite: strict`、本番では `secure`。
 *  - 12 時間(更新のたびに延びるので、最後に使ってから 12 時間)。
 */
export const sysadminCookieOptions: CookieOptionsWithName = {
  name: "sb-sysadmin-auth",
  path: "/",
  sameSite: "strict",
  secure: isProd,
  httpOnly: true,
  maxAge: 60 * 60 * 12,
};

/**
 * www / admin が共有するセッション cookie の設定(`client.ts` のブラウザ用クライアントと同じ)。
 * 本番では `.sehub.jp` に置いて共有する。ブラウザのクライアントが読み書きするので httpOnly にはできない。
 * (sysadmin はこれを使わず、`sysadminCookieOptions` で別にする。)
 */
export const sharedCookieOptions: CookieOptionsWithName = {
  domain: (process.env.NEXT_PUBLIC_COOKIE_DOMAIN ?? (isProd ? ".sehub.jp" : "")) || undefined,
  path: "/",
  sameSite: "lax",
  secure: isProd,
};

/** リクエストごとに作る(使い回さない)。環境変数が未設定ならすぐ失敗させる。 */
export function createServerSupabase(adapter: CookieAdapter, cookieOptions: CookieOptionsWithName): SupabaseClient {
  // NEXT_PUBLIC_* は参照の形のまま書く(ビルド時に埋め込まれるため)。
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) throw new Error("NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY が未設定です");
  return createServerClient(url, anonKey, {
    cookieOptions,
    cookies: {
      getAll: () => adapter.getAll(),
      setAll: (cookies, headers) => adapter.setAll(cookies as CookieToSet[], headers),
    },
  });
}
