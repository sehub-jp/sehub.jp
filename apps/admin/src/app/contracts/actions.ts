"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/company";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { parseContract, str, valuesOf } from "@/lib/form-input";
import { getSupabase } from "@/lib/supabase";

const KEYS = ["title", "clientId", "engineerId", "kind", "start", "end", "renewal", "unitPrice", "lower", "upper", "excess", "deduction", "note"];
const UUID = /^[0-9a-f-]{36}$/i;

function message(code: string | undefined): string {
  if (code === "23514") return "入力内容が正しくありません。";
  if (code === "23503") return "取引先か技術者が、この会社のものではありません。選び直してください。";
  if (code === "42501") return FORBIDDEN;
  if (code === "P0002") return "その契約は見つかりません。";
  return FAILED;
}

/** 契約を作る(id なし)/ 更新する(id あり)。金額も一緒に保存する。権限は DB(contract_save)が判断する。 */
export async function saveContract(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  const values = valuesOf(formData, KEYS);
  if (id && !UUID.test(id)) return { error: FAILED, values };
  const parsed = parseContract(formData);
  if ("error" in parsed) return { error: parsed.error, values };
  const v = parsed.value;

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("contract_save", {
    p_company: current.id,
    p_id: id || null,
    p_client: v.clientId,
    p_engineer: v.engineerId,
    p_kind: v.kind,
    p_title: v.title,
    p_start: v.start,
    p_end: v.end,
    p_renewal: v.renewal,
    p_note: v.note,
    p_unit_price: v.unitPrice,
    p_lower: v.lower,
    p_upper: v.upper,
    p_excess: v.excess,
    p_deduction: v.deduction,
  });
  if (error) return { error: message(error.code), values };

  revalidatePath("/", "layout");
  if (!id) redirect("/contracts");
  return { message: "保存しました。" };
}

function deleteMessage(code: string | undefined): string {
  if (code === "23503") return "精算や請求に使われているため、削除できません。";
  return message(code);
}

export async function deleteContract(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  if (!UUID.test(id)) return { error: FAILED };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("contract_delete", { p_company: current.id, p_id: id });
  if (error) return { error: deleteMessage(error.code) };
  revalidatePath("/", "layout");
  redirect("/contracts");
}
