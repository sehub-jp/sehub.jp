"use client";

import { useActionState } from "react";
import { AuthForm, FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { CompanyFields } from "../../company-fields";
import { createCompany } from "./actions";

export function NewCompanyForm() {
  const [state, action] = useActionState<FormState, FormData>(createCompany, null);
  const v = state?.values;
  return (
    <AuthForm action={action}>
      <CompanyFields
        defaults={{
          name: v?.name ?? "",
          kind: v?.kind === "corporation" ? "corporation" : "individual",
          corporateNumber: v?.corporateNumber ?? "",
          invoiceNumber: v?.invoiceNumber ?? "",
        }}
      />
      <FormError>{state?.error}</FormError>
      <SubmitButton>会社を作る</SubmitButton>
    </AuthForm>
  );
}
