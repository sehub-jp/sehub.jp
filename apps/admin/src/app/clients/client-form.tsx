"use client";

import { useActionState, useState } from "react";
import { AuthForm, FormError, SubmitButton, TextAreaField, TextField } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { CorporationSearch } from "../corporation-search";
import { saveClient } from "./actions";

export type ClientDefaults = { name: string; corporateNumber: string; invoiceNumber: string; address: string; note: string };

export function ClientForm({ id, defaults }: { id?: string; defaults: ClientDefaults }) {
  const [state, action] = useActionState<FormState, FormData>(saveClient, null);
  const [picked, setPicked] = useState<{ key: number; values: Partial<ClientDefaults> } | null>(null);
  const v = state?.values;
  const d: ClientDefaults = {
    name: picked?.values.name ?? v?.name ?? defaults.name,
    corporateNumber: picked?.values.corporateNumber ?? v?.corporateNumber ?? defaults.corporateNumber,
    invoiceNumber: picked?.values.invoiceNumber ?? v?.invoiceNumber ?? defaults.invoiceNumber,
    address: picked?.values.address ?? v?.address ?? defaults.address,
    note: v?.note ?? defaults.note,
  };
  return (
    <AuthForm action={action}>
      {id && <input type="hidden" name="id" value={id} />}
      <CorporationSearch
        label="国税庁のデータから探して入れる(任意)"
        onPick={(hit) =>
          setPicked({
            key: (picked?.key ?? 0) + 1,
            values: { name: hit.name, corporateNumber: hit.corporateNumber, invoiceNumber: hit.invoiceNumber ?? "", address: hit.address },
          })
        }
      />
      {/* 検索結果を選んだら、入力欄を作り直して値を入れる(欄は非制御のため)。 */}
      <div key={picked?.key ?? 0} className="flex flex-col gap-4">
        <TextField label="名前(会社名・屋号)" name="name" required maxLength={100} defaultValue={d.name} />
        <TextField label="法人番号(任意)" name="corporateNumber" maxLength={20} defaultValue={d.corporateNumber} description="13 桁。" />
        <TextField label="インボイス登録番号(任意)" name="invoiceNumber" maxLength={20} defaultValue={d.invoiceNumber} description="T + 13 桁。" />
        <TextField label="住所(任意)" name="address" maxLength={200} defaultValue={d.address} />
        <TextAreaField label="メモ(任意)" name="note" maxLength={1000} defaultValue={d.note} />
      </div>
      <FormError>{state?.error}</FormError>
      {state?.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
      <SubmitButton>{id ? "保存する" : "取引先を追加する"}</SubmitButton>
    </AuthForm>
  );
}
