import { invoiceMatchesCorporateNumber, isValidCorporateNumber, isValidInvoiceNumberFormat, normalizeNumber } from "@sehub/nta/number";
import type { CompanyKind } from "./company-labels";

export type CompanyInput = {
  name: string;
  kind: CompanyKind;
  corporateNumber: string | null;
  invoiceNumber: string | null;
};

/**
 * 会社のフォームの入力を確かめる。形式とチェックデジットだけで、国税庁との照合はしない(自己申告)。
 * DB にも同じ制約があるが、ここで分かりやすい日本語の案内を返す。
 */
export function parseCompanyForm(formData: FormData): { value: CompanyInput } | { error: string } {
  const name = String(formData.get("name") ?? "").trim();
  const kind = String(formData.get("kind") ?? "");
  const corporate = normalizeNumber(String(formData.get("corporateNumber") ?? ""));
  const invoice = normalizeNumber(String(formData.get("invoiceNumber") ?? ""));

  if (!name || name.length > 100) return { error: "名前は 1〜100 文字で入力してください。" };
  if (kind !== "individual" && kind !== "corporation") return { error: "種別を選んでください。" };
  if (corporate && kind !== "corporation") return { error: "法人番号は、法人のときだけ入力できます。" };
  if (corporate && !isValidCorporateNumber(corporate)) return { error: "法人番号が正しくありません(13 桁の数字)。" };
  if (invoice && !isValidInvoiceNumberFormat(invoice)) return { error: "インボイス登録番号が正しくありません(T と 13 桁の数字)。" };
  if (kind === "corporation" && corporate && invoice && !invoiceMatchesCorporateNumber(invoice, corporate)) {
    return { error: "法人のインボイス登録番号は、T + 法人番号になります。" };
  }
  return { value: { name, kind, corporateNumber: corporate || null, invoiceNumber: invoice || null } };
}

/** 入力し直せるよう、フォームの値を文字列のまま返す。 */
export function formValues(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of ["name", "kind", "corporateNumber", "invoiceNumber"]) out[key] = String(formData.get(key) ?? "");
  return out;
}
