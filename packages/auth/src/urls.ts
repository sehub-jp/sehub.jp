const isProd = process.env.NODE_ENV === "production";

/** ログインページを置くメインサイトの URL。 */
export const mainUrl = process.env.NEXT_PUBLIC_MAIN_URL ?? (isProd ? "https://sehub.jp" : "http://localhost:3000");

/** メインサイトのログインページ。`next` にはログイン後に戻りたいページの URL を渡す。 */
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
    const allowed =
      host === "sehub.jp" || host.endsWith(".sehub.jp") || (!isProd && host === "localhost");
    if (allowed && (url.protocol === "https:" || (!isProd && url.protocol === "http:"))) return url.toString();
  } catch {
    // 不正な URL はトップへ戻す。
  }
  return "/";
}
