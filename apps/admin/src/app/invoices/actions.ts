"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/company";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { isDate, str } from "@/lib/form-input";
import { isMonth, monthStart } from "@/lib/month";
import { getSupabase } from "@/lib/supabase";

const UUID = /^[0-9a-f-]{36}$/i;

function message(code: string | undefined): string {
  if (code === "P0001") return "発行元の住所が未設定です。「会社」の「請求書の発行元」に、住所を入れてください。";
  if (code === "P0002") return "対象が見つかりません(すでに状態が変わっているかもしれません)。画面を読み込み直してください。";
  if (code === "22023") return "支払期限は、発行日と同じか、それより後の日にしてください。";
  if (code === "42501") return FORBIDDEN;
  return FAILED;
}

/** 取引先・月の、確定した精算(まだ請求していないもの)から、請求書の下書きを作る。 */
export async function createInvoice(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const clientId = str(formData, "clientId");
  const month = str(formData, "month");
  if (!UUID.test(clientId) || !isMonth(month)) return { error: FAILED };
  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("invoice_create", { p_company: current.id, p_client: clientId, p_month: monthStart(month) });
  if (error || typeof data !== "string") return { error: message(error?.code) };
  revalidatePath("/invoices");
  redirect(`/invoices/${data}`);
}

/** 発行する。番号がつき、日付と発行元・宛先の内容が凍結される。 */
export async function issueInvoice(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  const issue = str(formData, "issueDate");
  const due = str(formData, "dueDate");
  if (!UUID.test(id)) return { error: FAILED };
  if (!isDate(issue) || !isDate(due)) return { error: "発行日と支払期限を入力してください。" };
  if (due < issue) return { error: "支払期限は、発行日と同じか、それより後の日にしてください。" };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("invoice_issue", { p_company: current.id, p_id: id, p_issue_date: issue, p_due_date: due });
  if (error) return { error: message(error.code) };
  revalidatePath("/", "layout");
  return null;
}

export async function markPaid(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  const paid = str(formData, "paidDate");
  if (!UUID.test(id)) return { error: FAILED };
  if (!isDate(paid)) return { error: "入金日を入力してください。" };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("invoice_mark_paid", { p_company: current.id, p_id: id, p_paid_date: paid });
  if (error) return { error: message(error.code) };
  revalidatePath("/", "layout");
  return null;
}

export async function unmarkPaid(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  if (!UUID.test(id)) return { error: FAILED };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("invoice_unmark_paid", { p_company: current.id, p_id: id });
  if (error) return { error: message(error.code) };
  revalidatePath("/", "layout");
  return null;
}

/** 下書きだけ消せる。精算は「まだ請求していない」に戻る。 */
export async function deleteInvoice(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  if (!UUID.test(id)) return { error: FAILED };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("invoice_delete", { p_company: current.id, p_id: id });
  if (error) return { error: message(error.code) };
  revalidatePath("/", "layout");
  redirect("/invoices");
}
