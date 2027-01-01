"use client";

import { useActionState } from "react";
import { AuthForm, FormError, SelectField, SubmitButton, TextAreaField, TextField } from "@sehub/ui/auth-form";
import { engineerKindLabel, options } from "@/lib/contracts";
import type { FormState } from "@/lib/form";
import { saveEngineer } from "./actions";

export type EngineerDefaults = { name: string; kind: string; partnerName: string; note: string; active: boolean };

export function EngineerForm({ id, defaults }: { id?: string; defaults: EngineerDefaults }) {
  const [state, action] = useActionState<FormState, FormData>(saveEngineer, null);
  const v = state?.values;
  const d = {
    name: v?.name ?? defaults.name,
    kind: v?.kind ?? defaults.kind,
    partnerName: v?.partnerName ?? defaults.partnerName,
    note: v?.note ?? defaults.note,
    active: v ? v.active === "on" : defaults.active,
  };
  return (
    <AuthForm action={action}>
      {id && <input type="hidden" name="id" value={id} />}
      <TextField label="名前" name="name" required maxLength={100} defaultValue={d.name} />
      <SelectField label="区分" name="kind" options={options(engineerKindLabel)} defaultValue={d.kind} required />
      <TextField label="協力会社名(協力会社の人のみ)" name="partnerName" maxLength={100} defaultValue={d.partnerName} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={d.active} className="accent-(--ui-foreground)" />
        新しい契約の候補に出す
      </label>
      <TextAreaField label="メモ(任意)" name="note" maxLength={1000} defaultValue={d.note} />
      <FormError>{state?.error}</FormError>
      {state?.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
      <SubmitButton>{id ? "保存する" : "技術者を追加する"}</SubmitButton>
    </AuthForm>
  );
}
