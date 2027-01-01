import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { adminUrl, loginUrl } from "@sehub/auth/urls";
import { getSupabase } from "./supabase";

import type { CompanyKind, CompanyRole, PaymentTerms } from "./company-labels";

export { kindLabel, roleLabel } from "./company-labels";
export type { CompanyKind, CompanyRole, PaymentTerms } from "./company-labels";

export type Company = {
  id: string;
  name: string;
  kind: CompanyKind;
  corporate_number: string | null;
  invoice_number: string | null;
  // 請求書の発行元の情報
  postal_code: string | null;
  address: string | null;
  phone: string | null;
  bank_info: string | null;
  payment_terms: PaymentTerms;
  /** ログイン中のユーザーのこの会社での role。 */
  role: CompanyRole;
};

/** 今見ている会社を覚える cookie。ただの選択なので、権限は信用しない(毎回、所属の一覧と照らす)。 */
export const COMPANY_COOKIE = "sehub-company";

type Row = { role: CompanyRole; companies: Omit<Company, "role"> | Omit<Company, "role">[] | null };

/**
 * ログイン中のユーザーと、所属している会社の一覧、今見ている会社。未ログインなら null。
 * 一覧は RLS が所属の会社だけに絞る。owner / admin は会社の全員の所属行も読めてしまうので、必ず自分の行に絞る。
 */
export const getCompanyContext = cache(async () => {
  const supabase = await getSupabase();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  const { data } = await supabase
    .from("company_members")
    .select("role, companies(id, name, kind, corporate_number, invoice_number, postal_code, address, phone, bank_info, payment_terms)")
    .eq("user_id", user.id);

  const companies: Company[] = ((data ?? []) as unknown as Row[]).flatMap((row) => {
    const c = Array.isArray(row.companies) ? row.companies[0] : row.companies;
    return c ? [{ ...c, role: row.role }] : [];
  });
  companies.sort((a, b) => a.name.localeCompare(b.name, "ja"));

  const wanted = (await cookies()).get(COMPANY_COOKIE)?.value;
  const current = companies.find((c) => c.id === wanted) ?? companies[0] ?? null;
  return { user, companies, current };
});

/** 会社のページ用。未ログインならログイン画面へ、会社が 1 つも無ければ作成画面へ送る。 */
export async function requireCompany() {
  const ctx = await getCompanyContext();
  if (!ctx) redirect(loginUrl(adminUrl));
  if (!ctx.current) redirect("/companies/new");
  return { user: ctx.user, companies: ctx.companies, current: ctx.current };
}
