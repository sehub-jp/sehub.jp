"use server";

import { revalidatePath } from "next/cache";
import { requireCompany } from "@/lib/company";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { parseHours, str } from "@/lib/form-input";
import { isMonth, monthStart } from "@/lib/month";
import { getSupabase } from "@/lib/supabase";

const UUID = /^[0-9a-f-]{36}$/i;

function message(code: string | undefined): string {
  if (code === "22023") return "この月は、契約の期間に入っていません。";
  if (code === "23514") return "入力内容が正しくありません。";
  if (code === "42501") return FORBIDDEN;
  if (code === "P0002") return "その契約(または稼働)は見つかりません。";
  return FAILED;
}

/** ある契約の、ある月の稼働(合計時間)を入れる。その月にすでにあれば上書きする。権限は DB(timesheet_save)が判断する。 */
export async function saveTimesheet(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const contractId = str(formData, "contractId");
  const month = str(formData, "month");
  const hoursText = str(formData, "hours");
  const note = str(formData, "note");
  const values = { hours: hoursText, note };
  if (!UUID.test(contractId) || !isMonth(month)) return { error: FAILED, values };
  const hours = parseHours(hoursText);
  if (hours === null || hours === undefined) return { error: "稼働時間を、0〜744 の数(小数第 1 位まで)で入力してください。", values };
  if (note.length > 500) return { error: "メモは 500 文字までです。", values };

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("timesheet_save", {
    p_company: current.id,
    p_contract: contractId,
    p_month: monthStart(month),
    p_hours: hours,
    p_note: note || null,
  });
  if (error) return { error: message(error.code), values };
  revalidatePath("/timesheets");
  return { message: "保存しました。", values };
}

/** その月の稼働を消して、未入力に戻す。 */
export async function deleteTimesheet(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const contractId = str(formData, "contractId");
  const month = str(formData, "month");
  if (!UUID.test(contractId) || !isMonth(month)) return { error: FAILED };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("timesheet_delete", { p_company: current.id, p_contract: contractId, p_month: monthStart(month) });
  if (error && error.code !== "P0002") return { error: message(error.code) };
  revalidatePath("/timesheets");
  return null;
}
