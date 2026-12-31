import { redirect } from "next/navigation";
import { getSupabase } from "./supabase";

export type Operator = { id: string; email: string | null };

/**
 * 今のセッションが、運営者としてどこまで進んでいるか。
 *  - anonymous: ログインしていない
 *  - not-operator: ログインしているが、運営者ではない(または運営者でなくなった)
 *  - needs-mfa-setup: 運営者。まだパスキーを登録していない
 *  - needs-mfa: 運営者。パスキーでの確認がまだ(aal1)
 *  - ok: 運営者で、パスキーも通っている(aal2)
 *
 * 最後の判定(ok)は DB の is_platform_admin() が行う。cookie の中身(JWT)をこのコードで読んだだけでは信用しない。
 */
export type SessionState =
  | { state: "anonymous" }
  | { state: "not-operator" }
  | { state: "needs-mfa-setup"; operator: Operator }
  | { state: "needs-mfa"; operator: Operator }
  | { state: "ok"; operator: Operator };

export async function getSessionState(): Promise<SessionState> {
  const supabase = await getSupabase();
  // getUser() は Supabase の認証サーバーに問い合わせて確かめる(cookie の値をそのまま信用しない)。
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return { state: "anonymous" };
  const operator: Operator = { id: user.id, email: user.email ?? null };

  const { data: registered } = await supabase.rpc("platform_admin_registered");
  if (registered !== true) return { state: "not-operator" };

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (!aal) return { state: "anonymous" };
  if (aal.currentLevel === "aal2") {
    const { data: isAdmin } = await supabase.rpc("is_platform_admin");
    return isAdmin === true ? { state: "ok", operator } : { state: "not-operator" };
  }
  return aal.nextLevel === "aal2" ? { state: "needs-mfa", operator } : { state: "needs-mfa-setup", operator };
}

/** 運営者として完全にログインしていなければ、あるべき画面へ送る。ページと Server Action の最初で呼ぶ。 */
export async function requireOperator(): Promise<Operator> {
  const s = await getSessionState();
  switch (s.state) {
    case "ok":
      return s.operator;
    case "needs-mfa":
      redirect("/mfa");
    case "needs-mfa-setup":
      redirect("/mfa/setup");
    default:
      redirect("/login");
  }
}

/**
 * パスキーの登録は、運営者だけができる。
 * 初回(まだ何も登録していない)か、パスキーで確認したあとの追加。パスワードだけで、追加の登録はできない。
 */
export async function requireEnrollable(): Promise<Operator> {
  const s = await getSessionState();
  if (s.state === "needs-mfa") redirect("/mfa");
  if (s.state !== "needs-mfa-setup" && s.state !== "ok") redirect("/login");
  return s.operator;
}

export type Passkey = { id: string; name: string };

/** 登録済み(確認済み)のパスキー。 */
export async function listPasskeys(): Promise<Passkey[]> {
  const supabase = await getSupabase();
  const { data } = await supabase.auth.mfa.listFactors();
  return (data?.webauthn ?? []).map((f) => ({ id: f.id, name: f.friendly_name || "(名前なし)" }));
}
