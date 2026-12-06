import type { Provider } from "@supabase/supabase-js";
import { getSupabase } from "./client";
import { mainUrl, safeNext } from "./urls";

export type AuthResult = { ok: true; message?: string } | { ok: false; error: string };

const NOT_CONFIGURED: AuthResult = { ok: false, error: "認証が設定されていません。" };

/** ログイン後に戻るページ(メインサイトの callback を経由する)。 */
function callbackUrl(next: string | null | undefined) {
  const url = new URL("/auth/callback", mainUrl);
  url.searchParams.set("next", safeNext(next));
  return url.toString();
}

export async function signInWithPassword(email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return error ? { ok: false, error: translate(error.message) } : { ok: true };
}

export async function signUpWithPassword(
  email: string,
  password: string,
  next?: string | null,
): Promise<AuthResult> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: callbackUrl(next) },
  });
  if (error) return { ok: false, error: translate(error.message) };
  // メール確認が有効な場合、session は空で、確認メールが送られる。
  return data.session
    ? { ok: true }
    : { ok: true, message: "確認メールを送信しました。メール内のリンクを開くと登録が完了します。" };
}

/** OAuth ログイン。成功するとブラウザが外部サービスへ移動する。 */
export async function signInWithOAuth(provider: Provider, next?: string | null): Promise<AuthResult> {
  const supabase = getSupabase();
  if (!supabase) return NOT_CONFIGURED;
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: callbackUrl(next) },
  });
  return error ? { ok: false, error: translate(error.message) } : { ok: true };
}

export async function signOut(): Promise<void> {
  await getSupabase()?.auth.signOut();
}

/** Supabase のよくあるエラーメッセージを日本語にする(未知のものはそのまま)。 */
function translate(message: string): string {
  const table: Record<string, string> = {
    "Invalid login credentials": "メールアドレスまたはパスワードが正しくありません。",
    "Email not confirmed": "メールアドレスの確認が完了していません。確認メールのリンクを開いてください。",
    "User already registered": "このメールアドレスはすでに登録されています。",
    "Signup requires a valid password": "パスワードを入力してください。",
  };
  if (table[message]) return table[message];
  if (/Password should be at least/i.test(message)) return "パスワードが短すぎます(6 文字以上)。";
  if (/rate limit/i.test(message)) return "リクエストが多すぎます。しばらくしてからもう一度お試しください。";
  return message;
}
