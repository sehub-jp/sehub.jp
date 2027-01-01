"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { getSupabase } from "@sehub/auth/client";
import { safeNext } from "@sehub/auth/urls";
import { ActionButton, AuthForm, FormError, PasswordField, TextField } from "@sehub/ui/auth-form";

export function LoginForm({ next }: { next: string | null }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  // 戻り先は自サイトのパスか sehub.jp 系のドメインに限る(オープンリダイレクト対策)。
  const done = () => window.location.assign(safeNext(next));

  function password(formData: FormData) {
    setError(undefined);
    start(async () => {
      const supabase = getSupabase();
      if (!supabase) return setError("ログインは、いまは使えません。");
      const { error } = await supabase.auth.signInWithPassword({
        email: String(formData.get("email") ?? "").trim(),
        password: String(formData.get("password") ?? ""),
      });
      // 理由は伝えない(登録の有無を調べられないように)。
      if (error) {
        if (error.status === 429) return setError("試行が多すぎます。しばらくしてからもう一度お試しください。");
        // パスワードが合っているときだけ返る。確認メールのリンクを開いていない人への案内。
        if (error.code === "email_not_confirmed") return setError("メールアドレスの確認が済んでいません。確認メールのリンクを開いてください。");
        return setError("メールアドレスかパスワードが正しくありません。");
      }
      done();
    });
  }

  function passkey() {
    setError(undefined);
    start(async () => {
      const supabase = getSupabase();
      if (!supabase) return setError("ログインは、いまは使えません。");
      const { error } = await supabase.auth.signInWithPasskey();
      if (error) {
        console.error("signInWithPasskey failed", error);
        const e = error as { name?: string; code?: string; status?: number; message?: string };
        const detail = [e.name, e.code, e.status, e.message].filter(Boolean).join(" / ");
        return setError(`パスキーでログインできませんでした(キャンセルされた可能性があります)。詳細: ${detail}`);
      }
      done();
    });
  }

  return (
    <div className="flex max-w-sm flex-col gap-6">
      <ActionButton onClick={passkey} pending={pending}>
        パスキーでログイン
      </ActionButton>
      <p className="text-sm text-muted-foreground">または、メールアドレスとパスワードで</p>
      <AuthForm onSubmit={password}>
        <TextField label="メールアドレス" name="email" type="email" autoComplete="username webauthn" required />
        <PasswordField label="パスワード" name="password" autoComplete="current-password" />
        <p className="-mt-2 text-xs">
          <Link href="/forgot-password" className="text-muted-foreground underline underline-offset-4">
            パスワードを忘れた方
          </Link>
        </p>
        <FormError>{error}</FormError>
        <ActionButton type="submit" pending={pending} variant="plain">
          ログイン
        </ActionButton>
      </AuthForm>
      <p className="text-sm text-muted-foreground">
        アカウントをお持ちでない方は{" "}
        <Link href="/signup" className="underline underline-offset-4">
          新規登録
        </Link>
      </p>
    </div>
  );
}
