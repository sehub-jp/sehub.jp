"use server";

import { revalidatePath } from "next/cache";
import { requireCompany } from "@/lib/company";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { getSupabase } from "@/lib/supabase";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f-]{36}$/i;
const ROLES = ["owner", "admin", "member"];

/** 所属を足す。相手は、先にアカウントを作ってメールを確認済みである必要がある。権限は DB が判断する。 */
export async function addMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const email = String(formData.get("email") ?? "").trim();
  const role = String(formData.get("role") ?? "member");
  if (!EMAIL.test(email) || email.length > 254) return { error: "メールアドレスを正しく入力してください。", values: { email } };
  if (!ROLES.includes(role)) return { error: FAILED, values: { email } };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("company_member_add", { p_company: current.id, p_email: email, p_role: role });
  if (error) {
    if (error.code === "P0002") {
      return { error: "そのメールアドレスのアカウントが見つからないか、メールが確認されていません。先に相手にアカウントを作ってもらってください。", values: { email } };
    }
    if (error.code === "23505") return { error: "すでにメンバーです。", values: { email } };
    return { error: error.code === "42501" ? FORBIDDEN : FAILED, values: { email } };
  }
  revalidatePath("/members");
  return { message: `${email} を追加しました。` };
}

/** 役割を変える(オーナーだけ)。 */
export async function setMemberRole(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const userId = String(formData.get("userId") ?? "");
  const role = String(formData.get("role") ?? "");
  if (!UUID.test(userId) || !ROLES.includes(role)) return { error: FAILED };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("company_member_set_role", { p_company: current.id, p_user_id: userId, p_role: role });
  if (error) {
    if (error.code === "P0001") return { error: "オーナーが 0 人になる変更はできません。" };
    return { error: error.code === "42501" ? FORBIDDEN : FAILED };
  }
  revalidatePath("/", "layout");
  return null;
}

/** 所属を外す(または自分が抜ける)。最後のオーナーは外れられない。 */
export async function removeMember(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const userId = String(formData.get("userId") ?? "");
  if (!UUID.test(userId)) return { error: FAILED };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("company_member_remove", { p_company: current.id, p_user_id: userId });
  if (error) {
    if (error.code === "P0001") return { error: "最後のオーナーは外せません。先に別のオーナーを決めてください。" };
    if (error.code === "P0002") {
      revalidatePath("/members");
      return { error: "すでにメンバーではありません。" };
    }
    return { error: error.code === "42501" ? FORBIDDEN : FAILED };
  }
  revalidatePath("/", "layout");
  return null;
}
