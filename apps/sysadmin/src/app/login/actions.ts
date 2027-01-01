"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form";
import { safePath, withNext } from "@/lib/paths";
import { getSupabase } from "@/lib/supabase";

// パスワードの誤り・存在しないアドレス・運営者ではないアカウントは、同じ文言にする
// (パスワードが合っていることや、運営者かどうかを、外から分からなくする)。
const FAILED = "メールアドレスまたはパスワードが違います。";
const TOO_MANY = "試行が多すぎます。しばらくしてからもう一度お試しください。";

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safePath(String(formData.get("next") ?? ""));

  if (!email || !password || email.length > 254 || password.length > 1000) return { error: FAILED, email };

  const supabase = await getSupabase();
  // 前のセッションが残っていれば、先に終わらせる(別のアカウントで入り直すとき)。
  await supabase.auth.signOut({ scope: "local" });

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.status === 429 ? TOO_MANY : FAILED, email };

  // パスワードが合っても、運営者として登録されていなければここで終わり。
  const { data: registered } = await supabase.rpc("platform_admin_registered");
  if (registered !== true) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: FAILED, email };
  }

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  // 認証アプリを登録済みならコードの入力へ、まだなら登録へ。
  redirect(withNext(aal?.nextLevel === "aal2" ? "/mfa" : "/mfa/setup", next));
}
