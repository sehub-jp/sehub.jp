"use server";

import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/form";
import { requireOperator } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FORBIDDEN = "この操作はできません。";
const FAILED = "処理できませんでした。しばらくしてからもう一度お試しください。";

/**
 * 運営者を追加する。相手は、先にアカウントを作ってメールを確認済みである必要がある。
 * 権限の判断は DB(platform_admin_add が is_platform_admin() を確かめる)。ここは画面への案内のために呼び出し元を確かめるだけ。
 * 追加の記録(audit_log)は DB の関数が残す。
 */
export async function addOperator(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireOperator();
  const email = String(formData.get("email") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  if (!EMAIL.test(email) || email.length > 254) return { error: "メールアドレスを正しく入力してください。", email };
  if (note.length > 100) return { error: "メモは 100 文字までです。", email };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("platform_admin_add", { p_email: email, p_note: note || null });
  if (error) {
    if (error.code === "P0002") {
      return { error: "そのメールアドレスのアカウントが見つからないか、メールが確認されていません。先に相手にアカウントを作ってもらってください。", email };
    }
    return { error: error.code === "42501" ? FORBIDDEN : FAILED, email };
  }

  revalidatePath("/operators");
  return { message: `${email} を運営者に追加しました。相手は次のログインで、認証アプリを登録します。` };
}

/** 運営者を外す。自分自身は外せない(自分で入れなくなるのを防ぐ)。最後の 1 人は DB が外させない。 */
export async function removeOperator(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireOperator();
  const userId = String(formData.get("userId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return { error: FAILED };
  if (userId === me.id) return { error: "自分自身は外せません。" };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("platform_admin_remove", { p_user_id: userId });
  if (error) {
    if (error.code === "P0001") return { error: "最後の 1 人は外せません。" };
    if (error.code === "P0002") {
      revalidatePath("/operators");
      return { error: "すでに運営者ではありません。" };
    }
    return { error: error.code === "42501" ? FORBIDDEN : FAILED };
  }

  revalidatePath("/operators");
  return null;
}
