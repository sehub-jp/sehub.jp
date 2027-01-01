"use client";

import { useActionState } from "react";
import { AuthForm, FormError, OtpField, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { verifyMfa } from "./actions";

export function MfaForm({ next }: { next: string }) {
  const [state, action] = useActionState<FormState, FormData>(verifyMfa, null);
  return (
    <AuthForm action={action}>
      <OtpField label="認証コード" name="code" description="認証アプリに表示されている 6 桁の数字です。" />
      <input type="hidden" name="next" value={next} />
      <FormError>{state?.error}</FormError>
      <SubmitButton>確認する</SubmitButton>
    </AuthForm>
  );
}
