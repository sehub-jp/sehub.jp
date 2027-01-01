"use client";

import { useActionState } from "react";
import { FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { removeOperator } from "./actions";

export function RemoveOperatorForm({ userId, email }: { userId: string; email: string }) {
  const [state, action] = useActionState<FormState, FormData>(removeOperator, null);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(`${email} を運営者から外しますか?`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="userId" value={userId} />
      <SubmitButton variant="plain">外す</SubmitButton>
      <FormError>{state?.error}</FormError>
    </form>
  );
}
