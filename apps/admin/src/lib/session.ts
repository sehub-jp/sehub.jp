import { redirect } from "next/navigation";
import { adminUrl, loginUrl } from "@sehub/auth/urls";
import { getSupabase } from "./supabase";

/**
 * ログイン中のユーザーを返す。いなければ主サイトのログイン画面へ送る。
 * サーバー側で信用できるのは getUser()(認証サーバーに確かめる)だけ。getSession() は使わない。
 */
export async function requireUser() {
  const supabase = await getSupabase();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect(loginUrl(adminUrl));
  return data.user;
}
