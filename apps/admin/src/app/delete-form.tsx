"use client";

import { useActionState } from "react";
import { FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";

/** 削除ボタン(確認つき)。成功すると action が一覧へ redirect する。 */
export function DeleteForm({
  action,
  id,
  label = "削除する",
  confirm,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  id: string;
  label?: string;
  confirm: string;
}) {
  const [state, run] = useActionState<FormState, FormData>(action, null);
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
      className="flex flex-col gap-1"
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant="plain">{label}</SubmitButton>
      <FormError>{state?.error}</FormError>
    </form>
  );
}
