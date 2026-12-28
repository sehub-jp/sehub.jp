import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

// NEXT_PUBLIC_* は参照の形のままビルド時に埋め込まれるので、分割代入せずに直接書く。
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** Supabase の接続情報が設定されているか。未設定なら認証機能は使えない。 */
export const authEnabled = Boolean(url && anonKey);

const isProd = process.env.NODE_ENV === "production";
// 本番ではセッション cookie を `.sehub.jp` に置き、www / admin / sysadmin で共有する。
// ローカルの本番ビルドなどで無効にしたいときは NEXT_PUBLIC_COOKIE_DOMAIN="" を設定する。
const cookieDomain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN ?? (isProd ? ".sehub.jp" : "");

let client: SupabaseClient | undefined;

/** ブラウザ用の Supabase クライアント(1 つだけ作って使い回す)。未設定なら null。 */
export function getSupabase(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  client ??= createBrowserClient(url, anonKey, {
    cookieOptions: {
      domain: cookieDomain || undefined,
      path: "/",
      sameSite: "lax",
      secure: isProd,
    },
  });
  return client;
}
