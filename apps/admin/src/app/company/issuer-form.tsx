"use client";

import { useActionState } from "react";
import { AuthForm, FormError, SelectField, SubmitButton, TextAreaField, TextField } from "@sehub/ui/auth-form";
import { options } from "@/lib/contracts";
import { paymentTermsLabel } from "@/lib/company-labels";
import type { FormState } from "@/lib/form";
import { updateIssuer } from "./actions";

export type IssuerDefaults = { postalCode: string; address: string; phone: string; bankInfo: string; paymentTerms: string };

/** 請求書の発行元の情報(請求書を発行するとき、この内容が請求書に写される)。 */
export function IssuerForm({ defaults }: { defaults: IssuerDefaults }) {
  const [state, action] = useActionState<FormState, FormData>(updateIssuer, null);
  const d = { ...defaults, ...(state?.values as Partial<IssuerDefaults> | undefined) };
  return (
    <AuthForm action={action}>
      <TextField label="郵便番号(任意)" name="postalCode" maxLength={8} defaultValue={d.postalCode} description="例: 100-0005" />
      <TextField label="住所(請求書の発行に必要)" name="address" maxLength={200} defaultValue={d.address} />
      <TextField label="電話番号(任意)" name="phone" maxLength={30} defaultValue={d.phone} />
      <TextAreaField
        label="振込先(任意)"
        name="bankInfo"
        rows={4}
        maxLength={300}
        defaultValue={d.bankInfo}
        description="銀行名・支店・種別・口座番号・名義など。そのまま請求書に載ります。"
      />
      <SelectField label="支払期限の決め方" name="paymentTerms" options={options(paymentTermsLabel)} defaultValue={d.paymentTerms} description="請求書を発行するとき、対象月から数えた日を初期値にします。" />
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
