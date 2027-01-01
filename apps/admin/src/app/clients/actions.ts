"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/company";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { parseClient, str, valuesOf } from "@/lib/form-input";
import { getSupabase } from "@/lib/supabase";

const KEYS = ["name", "corporateNumber", "invoiceNumber", "address", "note"];
const UUID = /^[0-9a-f-]{36}$/i;

function message(code: string | undefined): string {
  if (code === "23505") return "同じ法人番号の取引先が、すでにあります。";
  if (code === "23514") return "入力内容が正しくありません。";
  if (code === "42501") return FORBIDDEN;
  if (code === "P0002") return "その取引先は見つかりません。";
  return FAILED;
}

/** 取引先を作る(id なし)/ 更新する(id あり)。権限は DB(client_save)が判断する。 */
export async function saveClient(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  const values = valuesOf(formData, KEYS);
  if (id && !UUID.test(id)) return { error: FAILED, values };
  const parsed = parseClient(formData);
  if ("error" in parsed) return { error: parsed.error, values };
  const v = parsed.value;

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("client_save", {
    p_company: current.id,
    p_id: id || null,
    p_name: v.name,
    p_corporate_number: v.corporateNumber,
    p_invoice_number: v.invoiceNumber,
    p_address: v.address,
    p_note: v.note,
  });
  if (error) return { error: message(error.code), values };

  revalidatePath("/clients");
  if (!id) redirect("/clients");
  return { message: "保存しました。" };
}

/** 取引先を消す。契約に使われていれば消せない(DB の外部キー)。 */
export async function deleteClient(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  if (!UUID.test(id)) return { error: FAILED };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("client_delete", { p_company: current.id, p_id: id });
  if (error) {
    if (error.code === "23503") return { error: "契約に使われているため、消せません。先に契約を消してください。" };
    return { error: message(error.code) };
  }
  revalidatePath("/clients");
  redirect("/clients");
}
