"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireCompany } from "@/lib/company";
import { FAILED, FORBIDDEN, type FormState } from "@/lib/form";
import { parseEngineer, str, valuesOf } from "@/lib/form-input";
import { getSupabase } from "@/lib/supabase";

const KEYS = ["name", "kind", "partnerName", "note"];
const UUID = /^[0-9a-f-]{36}$/i;

function message(code: string | undefined): string {
  if (code === "23514") return "入力内容が正しくありません。";
  if (code === "42501") return FORBIDDEN;
  if (code === "P0002") return "その技術者は見つかりません。";
  return FAILED;
}

/** 技術者を作る(id なし)/ 更新する(id あり)。権限は DB(engineer_save)が判断する。 */
export async function saveEngineer(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  const values = { ...valuesOf(formData, KEYS), active: formData.get("active") === "on" ? "on" : "" };
  if (id && !UUID.test(id)) return { error: FAILED, values };
  const parsed = parseEngineer(formData);
  if ("error" in parsed) return { error: parsed.error, values };
  const v = parsed.value;

  const supabase = await getSupabase();
  const { error } = await supabase.rpc("engineer_save", {
    p_company: current.id,
    p_id: id || null,
    p_name: v.name,
    p_kind: v.kind,
    p_partner_name: v.partnerName,
    p_note: v.note,
    p_active: v.active,
  });
  if (error) return { error: message(error.code), values };

  revalidatePath("/engineers");
  if (!id) redirect("/engineers");
  return { message: "保存しました。" };
}

/** 技術者を消す。契約に使われていれば消せない(その場合は「稼働中」を外す)。 */
export async function deleteEngineer(_prev: FormState, formData: FormData): Promise<FormState> {
  const { current } = await requireCompany();
  const id = str(formData, "id");
  if (!UUID.test(id)) return { error: FAILED };
  const supabase = await getSupabase();
  const { error } = await supabase.rpc("engineer_delete", { p_company: current.id, p_id: id });
  if (error) {
    if (error.code === "23503") return { error: "契約に使われているため、消せません。「新しい契約の候補に出す」を外してください。" };
    return { error: message(error.code) };
  }
  revalidatePath("/engineers");
  redirect("/engineers");
}
