"use client";

import { useActionState } from "react";
import { AuthForm, FormError, PasswordField, SubmitButton, TextField } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { signIn } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, null);
  return (
    <AuthForm action={action}>
      <TextField label="メールアドレス" name="email" type="email" autoComplete="username" required maxLength={254} defaultValue={state?.email} />
      <PasswordField label="パスワード" name="password" autoComplete="current-password" required />
      <input type="hidden" name="next" value={next} />
      <FormError>{state?.error}</FormError>
      <SubmitButton>ログイン</SubmitButton>
    </AuthForm>
  );
}
