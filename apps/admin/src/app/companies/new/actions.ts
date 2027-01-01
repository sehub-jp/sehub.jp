"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COMPANY_COOKIE } from "@/lib/company";
import { parseCompanyForm, formValues } from "@/lib/company-input";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { searchCorporationsCached } from "@/lib/corporation-search";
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

export type CorporationHit = {
  corporateNumber: string;
  name: string;
  address: string;
  /** 登記記録が閉鎖されている(選べない)。 */
  closed: boolean;
  /** インボイスの登録。unknown は、確認できなかった。 */
  invoice: "registered" | "inactive" | "none" | "unknown";
  /** 登録が有効なときの、T + 法人番号。 */
  invoiceNumber: string | null;
};

export type CorporationSearchState =
  | { hits: CorporationHit[]; total: number; message?: undefined }
  | { hits?: undefined; total?: undefined; message: string };

/**
 * 法人を、国税庁のデータから探す(法人名、法人番号、T + 法人番号)。入力の手助けで、登録の条件にはしない。
 * 国税庁の検索は、ログインしていない人には使わせない(ID を止められないように)。
 * 返すのは、画面に出す分だけ(国税庁の応答をそのまま返さない)。
 */
export async function searchCorporations(query: string): Promise<CorporationSearchState> {
  await requireUser();
  const q = String(query ?? "").trim();
  if (!q) return { message: "法人名か法人番号を入力してください。" };
  if (q.length > 150) return { message: "検索語が長すぎます。" };

  const result = await searchCorporationsCached(q);
  switch (result.status) {
    case "invalid_format":
      return { message: "検索語を確かめてください。法人番号は 13 桁です(検査用数字が合っていません)。" };
    case "not_found":
      return { message: "該当する法人が見つかりませんでした。新しく作られた法人は、載るまで数日かかることがあります。手で入力して続けられます。" };
    case "error":
      return {
        message:
          result.reason === "too_many"
            ? "該当が多すぎます。法人名をもう少し足してください。"
            : "国税庁の検索を使えませんでした。手で入力して続けられます。",
      };
    case "found": {
      const data = result.data;
      if (data.by === "invoice") {
        return { message: "その番号は、法人番号のある法人ではありません(個人事業主の登録番号など)。個人事業主は「個人事業主」を選んでください。" };
      }
      return {
        total: data.total,
        hits: data.items.map(({ corporation: c, invoice }) => ({
          corporateNumber: c.corporateNumber,
          name: c.name,
          address: `${c.prefecture}${c.city}${c.street}`.trim() || c.outsideAddress || "",
          closed: Boolean(c.closeDate),
          invoice: invoice.status,
          invoiceNumber: invoice.status === "registered" ? invoice.number : null,
        })),
      };
    }
  }
}
