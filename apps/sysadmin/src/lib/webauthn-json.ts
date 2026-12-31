/**
 * Supabase のクライアントは、サーバーから来た WebAuthn のオプションを、ブラウザ用に ArrayBuffer へ変換して返す。
 * それを Server Action の戻り値(JSON)としてブラウザへ渡すため、base64url の文字列へ戻す。
 */
export function encodeBinary<T>(value: T): T {
  if (value instanceof ArrayBuffer) return Buffer.from(value).toString("base64url") as T;
  if (ArrayBuffer.isView(value)) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString("base64url") as T;
  }
  if (Array.isArray(value)) return value.map((v) => encodeBinary(v)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, encodeBinary(v)])) as T;
  }
  return value;
}

/** ブラウザから受け取った認証結果(JSON)の最低限の形を確かめる。中身の検証は Supabase が行う。 */
export function asCredentialJson(value: unknown): Record<string, unknown> | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== "string" || typeof v.response !== "object" || v.response === null) return null;
  if (JSON.stringify(value).length > 30_000) return null;
  return v;
}

/**
 * Supabase のクライアントは、認証結果に toJSON() があればそれをそのまま送る。
 * ブラウザから受け取った JSON を、その形に包んで渡す。
 */
export function wrapCredential(json: Record<string, unknown>): never {
  return { toJSON: () => json } as never;
}
