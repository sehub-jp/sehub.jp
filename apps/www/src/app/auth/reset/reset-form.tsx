"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { getSupabase } from "@sehub/auth/client";
import { ActionButton, AuthForm, FormError, PasswordField } from "@sehub/ui/auth-form";
import { MfaStepUp } from "../../mfa-step-up";

const MIN_PASSWORD = 8;
type State = "checking" | "form" | "mfa" | "failed";

/**
 * パスワード再設定のメールのリンクの行き先。リンクには 2 種類ある。
 *  - `?token_hash=…&type=recovery`(メールのテンプレートで作るリンク): 開いた端末・ブラウザで、そのまま確認する。
 *    別の端末でも使える。メールの安全確認(リンクを先に読み込むもの)では、トークンを使い切らない。
 *  - `?code=…`(Supabase の既定のリンク): 同じブラウザで再設定を頼んでいるときだけ、URL の code を自動で読んでセッションになる。
 */
export function ResetForm() {
  const router = useRouter();
  const [state, setState] = useState<State>("checking");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();
  // トークンは 1 回しか使えない。開発時の二重実行(Strict Mode)で、2 回目の確認をしないようにする。
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search + "&" + window.location.hash.replace(/^#/, ""));
    const supabase = getSupabase();
    if (params.get("error") || params.get("error_code") || !supabase) {
      // URL の値で画面を切り替える(外部の状態の読み込み)。
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState("failed");
      return;
    }
    const tokenHash = params.get("token_hash");
    if (tokenHash) {
      // トークンをアドレスバーや履歴に残さない。
      window.history.replaceState(null, "", window.location.pathname);
      if (params.get("type") !== "recovery") return setState("failed");
      void supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" }).then(({ data, error }) => setState(!error && data.session ? "form" : "failed"));
      return;
    }
    void supabase.auth.getSession().then(({ data }) => setState(data.session ? "form" : "failed"));
  }, []);

  function submit(formData: FormData) {
    setError(undefined);
    const password = String(formData.get("password") ?? "");
    if (password.length < MIN_PASSWORD) return setError(`パスワードは ${MIN_PASSWORD} 文字以上にしてください。`);
    start(async () => {
      const supabase = getSupabase();
      if (!supabase) return setState("failed");
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        // 認証アプリを登録しているアカウントは、メールのリンクだけでは変えられない(コードの確認を挟む)。
        if (error.code === "insufficient_aal") return setState("mfa");
        if (error.code === "same_password") return setError("いまのパスワードと同じです。別のパスワードにしてください。");
        if (error.code === "weak_password") return setError("このパスワードは弱すぎます。長くして、推測されにくいものにしてください。");
        if (error.status === 429) return setError("試行が多すぎます。しばらくしてからもう一度お試しください。");
        return setError("変更できませんでした。リンクの期限が切れている可能性があります。もう一度やり直してください。");
      }
      // パスワードを変えたら、ほかの端末のログインは終わらせる(パスワードが漏れていた場合に備える)。
      await supabase.auth.signOut({ scope: "others" });
      router.push("/account");
    });
  }

  if (state === "checking") return <p className="text-sm text-muted-foreground">確認しています…</p>;
  if (state === "failed") {
    return (
      <div className="flex max-w-sm flex-col gap-3 text-sm">
        <p role="alert" className="text-(--ui-destructive)">
          このリンクは使えません。期限が切れているか、すでに使われているか、別のブラウザで開いた可能性があります。
        </p>
        <p>
          <Link href="/forgot-password" className="underline underline-offset-4">
            もう一度、再設定のリンクを送る
          </Link>
        </p>
      </div>
    );
  }
  if (state === "mfa") {
    return (
      <div className="max-w-sm">
        <MfaStepUp onVerified={() => setState("form")}>
          このアカウントは認証アプリを登録しています。パスワードを変えるには、認証アプリのコードを入力してください。
        </MfaStepUp>
      </div>
    );
  }
  return (
    <AuthForm onSubmit={submit}>
      <PasswordField label="新しいパスワード" name="password" autoComplete="new-password" required />
      <p className="-mt-2 text-xs text-muted-foreground">{MIN_PASSWORD} 文字以上。</p>
      <FormError>{error}</FormError>
      <ActionButton type="submit" pending={pending}>
        パスワードを変更する
      </ActionButton>
    </AuthForm>
  );
}
