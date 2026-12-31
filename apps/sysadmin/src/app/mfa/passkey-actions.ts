"use server";

import { redirect } from "next/navigation";
import { safePath } from "@/lib/paths";
import { getSessionState, requireEnrollable } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { asCredentialJson, encodeBinary, wrapCredential } from "@/lib/webauthn-json";
import { relyingParty } from "@/lib/webauthn-rp";

export type PasskeyBegin =
  | { ok: true; factorId: string; challengeId: string; options: unknown }
  | { ok: false; error: string };
export type PasskeyFailure = { ok: false; error: string };

const TOO_MANY = "試行が多すぎます。しばらくしてからもう一度お試しください。";
const WRONG = "パスキーを確認できませんでした。もう一度お試しください。";

/** パスキーの登録を始める。ブラウザに渡す登録用のオプション(チャレンジ)を返す。 */
export async function beginPasskeyEnroll(rawName: string): Promise<PasskeyBegin> {
  const operator = await requireEnrollable();
  const name = rawName.trim();
  if (name.length < 1 || name.length > 40) return { ok: false, error: "名前は 1〜40 文字で入力してください。" };

  const supabase = await getSupabase();
  // 前に途中でやめた(確認していない)登録は消す。残ると、名前がぶつかる。
  const { data: all } = await supabase.auth.mfa.listFactors();
  for (const f of all?.all ?? []) {
    if (f.factor_type === "webauthn" && f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  }

  const { data: factor, error } = await supabase.auth.mfa.enroll({ factorType: "webauthn", friendlyName: name });
  if (error || !factor) {
    return { ok: false, error: "登録を始められませんでした。同じ名前がすでにあるか、パスキーが有効になっていない可能性があります。" };
  }

  const { rpId, rpOrigins } = relyingParty();
  const { data: challenge, error: challengeError } = await supabase.auth.mfa.challenge({
    factorId: factor.id,
    webauthn: { rpId, rpOrigins },
  });
  if (challengeError || !challenge || challenge.webauthn.type !== "create") {
    return { ok: false, error: "登録を始められませんでした。しばらくしてからもう一度お試しください。" };
  }

  const options = encodeBinary(challenge.webauthn.credential_options.publicKey);
  // ブラウザの表示に使う名前(サーバーが空で返したとき)
  if (!options.user.name) options.user.name = operator.email ?? name;
  if (!options.user.displayName) options.user.displayName = name;
  return { ok: true, factorId: factor.id, challengeId: challenge.id, options };
}

/** ブラウザが作ったパスキーを Supabase に確かめてもらい、登録を確定する。成功すると、このセッションは aal2 になる。 */
export async function finishPasskeyEnroll(input: {
  factorId: string;
  challengeId: string;
  credential: unknown;
}): Promise<PasskeyFailure> {
  await requireEnrollable();
  const credential = asCredentialJson(input.credential);
  if (!credential || typeof input.factorId !== "string" || typeof input.challengeId !== "string") {
    return { ok: false, error: WRONG };
  }

  const supabase = await getSupabase();
  const { rpId, rpOrigins } = relyingParty();
  const { error } = await supabase.auth.mfa.verify({
    factorId: input.factorId,
    challengeId: input.challengeId,
    webauthn: { type: "create", rpId, rpOrigins, credential_response: wrapCredential(credential) },
  });
  if (error) return { ok: false, error: error.status === 429 ? TOO_MANY : "登録を確認できませんでした。もう一度お試しください。" };
  redirect("/");
}

/** パスキーでの確認を始める。登録済みのパスキー(この運営者のもの)だけを受け付ける。 */
export async function beginPasskeyVerify(factorId: string): Promise<PasskeyBegin> {
  const s = await getSessionState();
  if (s.state !== "needs-mfa") redirect(s.state === "ok" ? "/" : s.state === "needs-mfa-setup" ? "/mfa/setup" : "/login");

  const supabase = await getSupabase();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (!factors?.webauthn.some((f) => f.id === factorId)) return { ok: false, error: WRONG };

  const { rpId, rpOrigins } = relyingParty();
  const { data: challenge, error } = await supabase.auth.mfa.challenge({ factorId, webauthn: { rpId, rpOrigins } });
  if (error || !challenge || challenge.webauthn.type !== "request") {
    return { ok: false, error: error?.status === 429 ? TOO_MANY : WRONG };
  }
  return {
    ok: true,
    factorId,
    challengeId: challenge.id,
    options: encodeBinary(challenge.webauthn.credential_options.publicKey),
  };
}

/** ブラウザの署名を Supabase に確かめてもらう。成功すると aal2 になり、戻り先へ進む。 */
export async function finishPasskeyVerify(input: {
  factorId: string;
  challengeId: string;
  credential: unknown;
  next: string;
}): Promise<PasskeyFailure> {
  const s = await getSessionState();
  if (s.state !== "needs-mfa") redirect(s.state === "ok" ? "/" : s.state === "needs-mfa-setup" ? "/mfa/setup" : "/login");
  const credential = asCredentialJson(input.credential);
  if (!credential || typeof input.factorId !== "string" || typeof input.challengeId !== "string") {
    return { ok: false, error: WRONG };
  }

  const supabase = await getSupabase();
  const { rpId, rpOrigins } = relyingParty();
  const { error } = await supabase.auth.mfa.verify({
    factorId: input.factorId,
    challengeId: input.challengeId,
    webauthn: { type: "request", rpId, rpOrigins, credential_response: wrapCredential(credential) },
  });
  if (error) return { ok: false, error: error.status === 429 ? TOO_MANY : WRONG };
  redirect(safePath(input.next));
}
