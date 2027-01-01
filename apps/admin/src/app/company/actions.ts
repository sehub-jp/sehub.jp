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

const PAYMENT_TERMS = ["end_of_next_month", "end_of_month_after_next"];

/** 請求書の発行元の情報(住所・電話・振込先・支払期限の決め方)。権限は DB(company_issuer_update)が判断する。 */
export async function updateIssuer(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const values = { postalCode: get("postalCode"), address: get("address"), phone: get("phone"), bankInfo: get("bankInfo"), paymentTerms: get("paymentTerms") };
  if (values.postalCode && !/^\d{3}-?\d{4}$/.test(values.postalCode.normalize("NFKC"))) return { error: "郵便番号は 7 桁の数字で入力してください(例: 100-0005)。", values };
  if (values.address.length > 200) return { error: "住所は 200 文字までです。", values };
  if (values.phone.length > 30) return { error: "電話番号は 30 文字までです。", values };
  if (values.bankInfo.length > 300) return { error: "振込先は 300 文字までです。", values };
  if (!PAYMENT_TERMS.includes(values.paymentTerms)) return { error: FAILED, values };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("company_issuer_update", {
    p_company: current.id,
    p_postal_code: values.postalCode.normalize("NFKC") || null,
    p_address: values.address || null,
    p_phone: values.phone || null,
    p_bank_info: values.bankInfo || null,
    p_payment_terms: values.paymentTerms,
  });
  if (error) return { error: error.code === "42501" ? FORBIDDEN : error.code === "23514" ? "入力内容が正しくありません。" : FAILED, values };
  revalidatePath("/", "layout");
  return { message: "保存しました。", values };
}
