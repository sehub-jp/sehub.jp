"use client";

import { useActionState } from "react";
import { AuthForm, FormError, SelectField, SubmitButton, TextAreaField, TextField } from "@sehub/ui/auth-form";
import { contractKindLabel, options, renewalLabel } from "@/lib/contracts";
import type { FormState } from "@/lib/form";
import { saveContract } from "./actions";

export type ContractDefaults = {
  title: string;
  clientId: string;
  engineerId: string;
  kind: string;
  start: string;
  end: string;
  renewal: string;
  unitPrice: string;
  lower: string;
  upper: string;
  excess: string;
  deduction: string;
  note: string;
};

export type Choice = { value: string; label: string };

export function ContractForm({
  id,
  defaults,
  clients,
  engineers,
}: {
  id?: string;
  defaults: ContractDefaults;
  clients: Choice[];
  engineers: Choice[];
}) {
  const [state, action] = useActionState<FormState, FormData>(saveContract, null);
  const v = state?.values;
  const d: ContractDefaults = { ...defaults, ...(v as Partial<ContractDefaults> | undefined) };
  return (
    <AuthForm action={action}>
      {id && <input type="hidden" name="id" value={id} />}
      <TextField label="案件名" name="title" required maxLength={100} defaultValue={d.title} />
      <SelectField label="取引先" name="clientId" options={clients} defaultValue={d.clientId} required />
      <SelectField label="技術者" name="engineerId" options={engineers} defaultValue={d.engineerId} required />
      <SelectField label="契約の種類" name="kind" options={options(contractKindLabel)} defaultValue={d.kind} required />
      <TextField label="開始日" name="start" type="date" required defaultValue={d.start} />
      <TextField label="終了日(任意)" name="end" type="date" defaultValue={d.end} description="空なら、期間の定めなし。" />
      <SelectField label="更新の方針" name="renewal" options={options(renewalLabel)} defaultValue={d.renewal} description="満了が近いのに「未定」のままだと、ホームで知らせます。" />
      <fieldset className="flex flex-col gap-4 border border-border p-3">
        <legend className="px-1 text-sm font-medium">金額(オーナーと管理者だけが見られます)</legend>
        <TextField label="月額単価(円)" name="unitPrice" required inputMode="numeric" maxLength={12} defaultValue={d.unitPrice} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="精算幅の下限(時間)" name="lower" inputMode="decimal" maxLength={6} defaultValue={d.lower} />
          <TextField label="精算幅の上限(時間)" name="upper" inputMode="decimal" maxLength={6} defaultValue={d.upper} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <TextField label="超過単価(円/時間・任意)" name="excess" inputMode="numeric" maxLength={9} defaultValue={d.excess} />
          <TextField label="控除単価(円/時間・任意)" name="deduction" inputMode="numeric" maxLength={9} defaultValue={d.deduction} />
        </div>
        <p className="text-xs text-muted-foreground">超過・控除単価が空のときは、月額単価 ÷ 上限(下限)で計算する想定です。</p>
      </fieldset>
      <TextAreaField label="メモ(任意)" name="note" maxLength={1000} defaultValue={d.note} />
      <FormError>{state?.error}</FormError>
      {state?.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
      <SubmitButton>{id ? "保存する" : "契約を追加する"}</SubmitButton>
    </AuthForm>
  );
}
