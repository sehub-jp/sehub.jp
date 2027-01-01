"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COMPANY_COOKIE } from "@/lib/company";
import { parseCompanyForm, formValues } from "@/lib/company-input";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { requireUser } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

/** 会社を作る。作った人が owner になる(DB の company_create)。 */
export async function createCompany(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = formValues(formData);
  const parsed = parseCompanyForm(formData);
  if ("error" in parsed) return { error: parsed.error, values };
  const { name, kind, corporateNumber, invoiceNumber } = parsed.value;

  const supabase = await getSupabase();
  const { data, error } = await supabase.rpc("company_create", {
    p_name: name,
    p_kind: kind,
    p_corporate_number: corporateNumber,
    p_invoice_number: invoiceNumber,
  });
  if (error || typeof data !== "string") {
    if (error?.code === "P0001") return { error: "作れる会社は 1 人 10 までです。", values };
    if (error?.code === "23514") return { error: "入力内容が正しくありません。", values };
    return { error: error?.code === "42501" ? FORBIDDEN : FAILED, values };
  }

  // 作った会社を、今見る会社にする。
  (await cookies()).set(COMPANY_COOKIE, data, { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production", httpOnly: true, maxAge: 60 * 60 * 24 * 365 });
  redirect("/");
}
