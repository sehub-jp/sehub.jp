/** ログイン後の戻り先。自サイト内のパスだけを許す(オープンリダイレクトの対策)。 */
export function safePath(next: string | null | undefined): string {
  if (!next || next.length > 500) return "/";
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  // 制御文字・改行を含むものは捨てる
  if (/[\u0000-\u001f\u007f]/.test(next)) return "/";
  // ログイン関連の画面へ戻すと、行き来になるだけ
  if (next === "/login" || next.startsWith("/login?") || next.startsWith("/mfa")) return "/";
  return next;
}

/** `/mfa` などへ、戻り先を付けて送る。戻り先がトップなら付けない。 */
export function withNext(path: string, next: string): string {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}
