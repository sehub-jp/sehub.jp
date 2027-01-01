"use client";

import { useActionState } from "react";
import { AuthForm, FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { CompanyFields, type CompanyDefaults } from "../company-fields";
import { updateCompany } from "./actions";

export function EditCompanyForm({ defaults }: { defaults: CompanyDefaults }) {
  const [state, action] = useActionState<FormState, FormData>(updateCompany, null);
  const v = state?.values;
  return (
    <AuthForm action={action}>
      <CompanyFields
        defaults={{
          name: v?.name ?? defaults.name,
          kind: v?.kind === "corporation" || v?.kind === "individual" ? v.kind : defaults.kind,
          corporateNumber: v?.corporateNumber ?? defaults.corporateNumber,
          invoiceNumber: v?.invoiceNumber ?? defaults.invoiceNumber,
        }}
      />
      <FormError>{state?.error}</FormError>
      {state?.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
      <SubmitButton>保存する</SubmitButton>
    </AuthForm>
  );
}
