const isProd = process.env.NODE_ENV === "production";

/** 主サイト(ログインページがある)。 */
export const mainUrl = process.env.NEXT_PUBLIC_MAIN_URL ?? (isProd ? "https://sehub.jp" : "http://localhost:3000");
/** 会社の管理者向けの管理端。 */
export const adminUrl = process.env.NEXT_PUBLIC_ADMIN_URL ?? (isProd ? "https://admin.sehub.jp" : "http://localhost:3001");
/** 運営者向けの管理端。 */
export const sysadminUrl =
  process.env.NEXT_PUBLIC_SYSADMIN_URL ?? (isProd ? "https://sysadmin.sehub.jp" : "http://localhost:3002");

/** 主サイトのログインページ。`next` にはログイン後に戻りたいページの URL を渡す。 */
export function loginUrl(next?: string) {
  const url = new URL("/login", mainUrl);
  if (next) url.searchParams.set("next", next);
  return url.toString();
}

/** ログイン後の戻り先として安全な URL か(自サイト内のパス、または sehub.jp 系のドメイン)。 */
export function safeNext(next: string | null | undefined): string {
  if (!next) return "/";
  // 同一サイト内のパスのみ(`//evil.com` のようなプロトコル相対 URL は除く)。
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  try {
    const url = new URL(next);
    const host = url.hostname;
    const allowed = host === "sehub.jp" || host.endsWith(".sehub.jp") || (!isProd && host === "localhost");
    if (allowed && (url.protocol === "https:" || (!isProd && url.protocol === "http:"))) return url.toString();
  } catch {
    // 不正な URL はトップへ戻す。
  }
  return "/";
}

/**
 * パスキー(WebAuthn)を結びつけるドメイン(Relying Party ID)。
 * 本番は `sehub.jp`(www・admin・sysadmin など、すべてのサブドメインで同じパスキーを使う)。ローカルは `localhost`。
 * Supabase の設定(`webauthn.rp_id`)と必ず同じ値にする。違うと登録も確認も失敗する。
 */
export function webauthnRpId(siteUrl: string): string {
  const host = new URL(siteUrl).hostname;
  return host === "sehub.jp" || host.endsWith(".sehub.jp") ? "sehub.jp" : host;
}
