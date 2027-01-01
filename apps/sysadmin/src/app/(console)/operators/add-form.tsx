"use client";

import { useActionState } from "react";
import { AuthForm, FormError, SubmitButton, TextField } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { addOperator } from "./actions";

export function AddOperatorForm() {
  const [state, action] = useActionState<FormState, FormData>(addOperator, null);
  return (
    <AuthForm action={action}>
      <TextField label="メールアドレス" name="email" type="email" required maxLength={254} defaultValue={state?.email} description="先にアカウントを作り、メールを確認済みの人だけ追加できます。" />
      <TextField label="メモ(任意)" name="note" maxLength={100} />
      <FormError>{state?.error}</FormError>
      {state?.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
      <SubmitButton>運営者に追加する</SubmitButton>
    </AuthForm>
  );
}
