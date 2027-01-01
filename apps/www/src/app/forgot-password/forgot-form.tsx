"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { getSupabase } from "@sehub/auth/client";
import { ActionButton, AuthForm, FormError, TextField } from "@sehub/ui/auth-form";

export function ForgotForm() {
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const [pending, start] = useTransition();

  function submit(formData: FormData) {
    setError(undefined);
    const email = String(formData.get("email") ?? "").trim();
    if (!email) return;
    start(async () => {
      const supabase = getSupabase();
      if (!supabase) return setError("いまは使えません。");
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        // リンクの行き先(Supabase の「許可するリダイレクト先」に入っている必要がある)。
        redirectTo: `${window.location.origin}/auth/reset`,
      });
      if (error?.status === 429) return setError("試行が多すぎます。しばらくしてからもう一度お試しください。");
      // 登録のないアドレスでも、同じ画面にする(登録の有無を、外から調べられないようにするため)。
      setSentTo(email);
    });
  }

  if (sentTo) {
    return (
      <div className="flex max-w-sm flex-col gap-3 text-sm">
        <p>{sentTo} が登録されていれば、再設定のリンクを送りました。メールを確認してください。</p>
        <p className="text-muted-foreground">
          リンクは、この端末のこのブラウザで開いてください。届かないときは、迷惑メールのフォルダを確認してください。
        </p>
        <p>
          <Link href="/login" className="underline underline-offset-4">
            ログインへ戻る
          </Link>
        </p>
      </div>
    );
  }

  return (
    <AuthForm onSubmit={submit}>
      <TextField label="メールアドレス" name="email" type="email" autoComplete="username" required maxLength={254} />
      <FormError>{error}</FormError>
      <ActionButton type="submit" pending={pending}>
        再設定のリンクを送る
      </ActionButton>
    </AuthForm>
  );
}
