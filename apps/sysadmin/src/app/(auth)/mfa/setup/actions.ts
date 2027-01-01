"use server";

import { redirect } from "next/navigation";
import { getSessionState } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

export type EnrollState =
  | null
  | { error: string }
  | { factorId: string; qr: string; secret: string; error?: undefined };

/** 認証アプリの登録は、運営者だけができる。初回(コード未登録)か、コードまで通ったあとの追加。 */
async function requireEnrollable() {
  const s = await getSessionState();
  if (s.state === "needs-mfa") redirect("/mfa");
  if (s.state !== "needs-mfa-setup" && s.state !== "ok") redirect("/login");
}

/** 登録を始める。QR コードと、手で入れるためのシークレットを返す。 */
export async function startEnroll(): Promise<EnrollState> {
  await requireEnrollable();
  const supabase = await getSupabase();

  // 前に途中でやめた(確認していない)登録は消す。残ると、名前がぶつかったり、増え続けたりする。
  const { data: all } = await supabase.auth.mfa.listFactors();
  for (const f of all?.all ?? []) {
    if (f.factor_type === "totp" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    issuer: "SeHub.JP 運営",
    friendlyName: `sysadmin ${new Date().toISOString()}`,
  });
  if (error || !data) return { error: "登録を始められませんでした。しばらくしてからもう一度お試しください。" };
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** 認証アプリに出たコードで、登録を確定する。 */
export async function confirmEnroll(_prev: { error?: string } | null, formData: FormData): Promise<{ error?: string } | null> {
  await requireEnrollable();
  const factorId = String(formData.get("factorId") ?? "");
  const code = String(formData.get("code") ?? "").replace(/\s/g, "");
  if (!factorId || !/^\d{6}$/.test(code)) return { error: "6 桁の数字を入力してください。" };

  const supabase = await getSupabase();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) {
    return { error: error.status === 429 ? "試行が多すぎます。しばらくしてからもう一度お試しください。" : "コードが正しくありません。認証アプリに表示されている最新の 6 桁を入力してください。" };
  }
  // 確定すると、このセッションは aal2 になる。
  redirect("/");
}
