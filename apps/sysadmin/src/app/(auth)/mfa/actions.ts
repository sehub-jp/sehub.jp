"use server";

import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form";
import { safePath } from "@/lib/paths";
import { getSessionState } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

const WRONG = "コードが正しくありません。認証アプリに表示されている最新の 6 桁を入力してください。";

/** 認証アプリのコードを確かめて、セッションを aal2 にする。 */
export async function verifyMfa(_prev: FormState, formData: FormData): Promise<FormState> {
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  const next = safePath(String(formData.get("next") ?? ""));

  // この画面の対象は「運営者で、パスワードは通ったが、コードはまだ」の人だけ。
  const s = await getSessionState();
  if (s.state !== "needs-mfa") redirect(s.state === "ok" ? next : s.state === "needs-mfa-setup" ? "/mfa/setup" : "/login");

  if (!/^\d{6}$/.test(code)) return { error: "6 桁の数字を入力してください。" };

  const supabase = await getSupabase();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  // 認証アプリを 2 台登録していると、どちらのコードかは分からない。登録済みのものを順に試す。
  for (const factor of factors?.totp ?? []) {
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
    if (!error) redirect(next);
    if (error.status === 429) return { error: "試行が多すぎます。しばらくしてからもう一度お試しください。" };
  }
  return { error: WRONG };
}
