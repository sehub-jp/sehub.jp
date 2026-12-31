"use server";

import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase";

/** ログアウト。この端末のセッションだけ終わらせる(www / admin のログインには触れない)。 */
export async function signOut() {
  const supabase = await getSupabase();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
