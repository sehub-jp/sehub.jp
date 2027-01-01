"use server";

import { revalidatePath } from "next/cache";
import { requireCompany } from "@/lib/company";
import { parseCompanyForm, formValues } from "@/lib/company-input";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { getSupabase } from "@/lib/supabase";

/** 今の会社の情報を変える。権限の判断は DB(company_update が owner / admin か確かめる)。 */
export async function updateCompany(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const values = formValues(formData);
  const parsed = parseCompanyForm(formData);
  if ("error" in parsed) return { error: parsed.error, values };
  const { name, kind, corporateNumber, invoiceNumber } = parsed.value;

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("company_update", {
    p_company: current.id,
    p_name: name,
    p_kind: kind,
    p_corporate_number: corporateNumber,
    p_invoice_number: invoiceNumber,
  });
  if (error) {
    if (error.code === "23514") return { error: "入力内容が正しくありません。", values };
    return { error: error.code === "42501" ? FORBIDDEN : FAILED, values };
  }
  revalidatePath("/", "layout");
  return { message: "保存しました。" };
}
