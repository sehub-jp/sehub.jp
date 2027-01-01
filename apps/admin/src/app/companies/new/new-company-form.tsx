"use client";

import { useActionState, useState } from "react";
import { AuthForm, FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { CompanyKind } from "@/lib/company-labels";
import type { FormState } from "@/lib/form";
import { CompanyFields, type CompanyDefaults } from "../../company-fields";
import { createCompany } from "./actions";
import { CorporationSearch } from "../../corporation-search";

export function NewCompanyForm() {
  const [state, action] = useActionState<FormState, FormData>(createCompany, null);
  const v = state?.values;
  const [kind, setKind] = useState<CompanyKind>(v?.kind === "corporation" ? "corporation" : "individual");
  // 検索結果を選んだら、その値を入れ直す。入力欄は defaultValue の(非制御の)ままなので、key を変えて作り直す。
  const [picked, setPicked] = useState<{ key: number; values: CompanyDefaults } | null>(null);

  const defaults: CompanyDefaults = picked?.values ?? {
    name: v?.name ?? "",
    kind: v?.kind === "corporation" ? "corporation" : "individual",
    corporateNumber: v?.corporateNumber ?? "",
    invoiceNumber: v?.invoiceNumber ?? "",
  };

  return (
    <AuthForm action={action}>
      {kind === "corporation" && (
        <CorporationSearch
          onPick={(hit) =>
            setPicked({
              key: (picked?.key ?? 0) + 1,
              values: { name: hit.name, kind: "corporation", corporateNumber: hit.corporateNumber, invoiceNumber: hit.invoiceNumber ?? "" },
            })
          }
        />
      )}
      <CompanyFields key={picked?.key ?? 0} defaults={defaults} onKindChange={setKind} />
      <FormError>{state?.error}</FormError>
      <SubmitButton>会社を作る</SubmitButton>
    </AuthForm>
  );
}
