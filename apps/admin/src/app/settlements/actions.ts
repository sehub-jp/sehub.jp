"use server";

import { revalidatePath } from "next/cache";
import { requireCompany } from "@/lib/company";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { str } from "@/lib/form-input";
import { isMonth, monthStart } from "@/lib/month";
import { getSupabase } from "@/lib/supabase";

const UUID = /^[0-9a-f-]{36}$/i;

function message(code: string | undefined): string {
  if (code === "P0001") return "確定した精算は変えられません。先に確定を取り消してください(請求書に入っていれば、取り消せません)。";
  if (code === "P0002") return "稼働が未入力か、対象の精算が見つかりません。";
  if (code === "23514") return "入力内容が正しくありません。手作業の加減には、理由が必要です。";
  if (code === "42501") return FORBIDDEN;
  return FAILED;
}

/** 精算を作る / 計算し直す(下書きのとき)。稼働と契約の今の金額から計算して、その時点の値を保存する。 */
export async function saveSettlement(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const contractId = str(formData, "contractId");
  const month = str(formData, "month");
  const manualText = str(formData, "manual").normalize("NFKC").replace(/[,\s]/g, "");
  const reason = str(formData, "reason");
  const values = { manual: str(formData, "manual"), reason };
  if (!UUID.test(contractId) || !isMonth(month)) return { error: FAILED, values };
  if (manualText !== "" && !/^-?\d{1,9}$/.test(manualText)) return { error: "手作業の加減は、円の整数で入力してください(値引きはマイナス)。", values };
  const manual = manualText === "" ? 0 : Number(manualText);
  if (manual !== 0 && !reason) return { error: "手作業で加減するときは、理由を書いてください。", values };
  if (reason.length > 200) return { error: "理由は 200 文字までです。", values };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("settlement_save", {
    p_company: current.id,
    p_contract: contractId,
    p_month: monthStart(month),
    p_manual: manual,
    p_reason: reason || null,
  });
  if (error) return { error: message(error.code), values };
  revalidatePath("/settlements");
  return { message: "保存しました。", values };
}

async function act(formData: FormData, fn: "settlement_confirm" | "settlement_unconfirm" | "settlement_delete"): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  if (!UUID.test(id)) return { error: FAILED };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc(fn, { p_company: current.id, p_id: id });
  if (error) return { error: message(error.code) };
  revalidatePath("/settlements");
  revalidatePath("/invoices");
  return null;
}

export async function confirmSettlement(_prev: FormState, formData: FormData): Promise<FormState> {
  return act(formData, "settlement_confirm");
}
export async function unconfirmSettlement(_prev: FormState, formData: FormData): Promise<FormState> {
  return act(formData, "settlement_unconfirm");
}
export async function deleteSettlement(_prev: FormState, formData: FormData): Promise<FormState> {
  return act(formData, "settlement_delete");
}
