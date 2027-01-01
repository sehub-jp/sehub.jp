"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { getSupabase } from "@sehub/auth/client";
import { ActionButton, AuthForm, FormError, PasswordField, TextField } from "@sehub/ui/auth-form";

const MIN_PASSWORD = 8;

export function SignupForm() {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [sentTo, setSentTo] = useState<string>();
  const [email, setEmail] = useState("");
  const [pending, start] = useTransition();

  function submit(formData: FormData) {
    setError(undefined);
    const address = String(formData.get("email") ?? "").trim();
    const password = String(formData.get("password") ?? "");
    setEmail(address);
    if (password.length < MIN_PASSWORD) return setError(`パスワードは ${MIN_PASSWORD} 文字以上にしてください。`);

    start(async () => {
      const supabase = getSupabase();
      if (!supabase) return setError("登録は、いまは使えません。");
      const { data, error } = await supabase.auth.signUp({
        email: address,
        password,
        // 確認メールのリンクの行き先(Supabase の「許可するリダイレクト先」に入っている必要がある)。
        options: { emailRedirectTo: `${window.location.origin}/auth/confirmed` },
      });
      // 確認済みのアドレスは、Supabase がエラーで返す。画面では、普通に登録したときと同じにする(登録の有無を出さない)。
      if (error?.code === "user_already_exists") return setSentTo(address);
      if (error) {
        if (error.status === 429) return setError("試行が多すぎます。しばらくしてからもう一度お試しください。");
        if (error.code === "weak_password") return setError("このパスワードは弱すぎます。長くして、推測されにくいものにしてください。");
        if (error.code === "validation_failed" || error.code === "email_address_invalid") return setError("メールアドレスを正しく入力してください。");
        return setError("登録できませんでした。しばらくしてからもう一度お試しください。");
      }
      // メールの確認を求める設定のときは、まだセッションは無い。
      if (data?.session) return router.push("/account");
      setSentTo(address);
    });
  }

  if (sentTo) {
    return (
      <div className="flex max-w-sm flex-col gap-3 text-sm">
        <p>{sentTo} に確認メールを送りました。メールのリンクを開いて、登録を完了してください。</p>
        <p className="text-muted-foreground">
          届かないときは、迷惑メールのフォルダを確認してください。すでに登録済みのアドレスの場合は、メールは届きません。その場合は{" "}
          <Link href="/login" className="underline underline-offset-4">
            ログイン
          </Link>
          してください。
        </p>
      </div>
    );
  }

  return (
    <div className="flex max-w-sm flex-col gap-6">
      <AuthForm onSubmit={submit}>
        <TextField label="メールアドレス" name="email" type="email" autoComplete="username" required maxLength={254} defaultValue={email} />
        <PasswordField label="パスワード" name="password" autoComplete="new-password" required />
        <p className="-mt-2 text-xs text-muted-foreground">{MIN_PASSWORD} 文字以上。</p>
        <FormError>{error}</FormError>
        <ActionButton type="submit" pending={pending}>
          登録する
        </ActionButton>
      </AuthForm>
      <p className="text-sm text-muted-foreground">
        登録済みの方は{" "}
        <Link href="/login" className="underline underline-offset-4">
          ログイン
        </Link>
      </p>
    </div>
  );
}
