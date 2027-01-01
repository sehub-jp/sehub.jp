"use client";

import { useActionState } from "react";
import { FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { confirmSettlement, deleteSettlement, saveSettlement, unconfirmSettlement } from "./actions";

const field = "h-8 border border-(--ui-input) bg-background px-2 text-sm text-foreground";

/** 精算を作る / 計算し直す(下書き)。手作業の加減は、理由つき。 */
export function SaveSettlementForm({
  contractId,
  month,
  manual,
  reason,
  exists,
}: {
  contractId: string;
  month: string;
  manual: number;
  reason: string;
  exists: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(saveSettlement, null);
  const v = state?.values;
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="contractId" value={contractId} />
      <input type="hidden" name="month" value={month} />
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        手作業の加減(円・任意)
        <input name="manual" inputMode="numeric" maxLength={11} defaultValue={v?.manual ?? (manual ? String(manual) : "")} className={`${field} w-32`} />
      </label>
      <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-muted-foreground">
        理由(加減するとき)
        <input name="reason" maxLength={200} defaultValue={v?.reason ?? reason} className={field} />
      </label>
      <SubmitButton variant={exists ? "plain" : "solid"}>{exists ? "計算し直す" : "精算を作る"}</SubmitButton>
      <div className="basis-full">
        <FormError>{state?.error}</FormError>
        {state?.message && (
          <p role="status" className="text-xs">
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}

function IdForm({
  action,
  id,
  label,
  confirm,
  solid,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  id: string;
  label: string;
  confirm?: string;
  solid?: boolean;
}) {
  const [state, run] = useActionState<FormState, FormData>(action, null);
  return (
    <form
      action={run}
      onSubmit={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className="flex flex-col gap-1"
    >
      <input type="hidden" name="id" value={id} />
      <SubmitButton variant={solid ? "solid" : "plain"}>{label}</SubmitButton>
      <FormError>{state?.error}</FormError>
    </form>
  );
}

export const ConfirmButton = ({ id }: { id: string }) => <IdForm action={confirmSettlement} id={id} label="確定する" solid confirm="この精算を確定しますか?(確定すると、請求書に入れられます)" />;
export const UnconfirmButton = ({ id }: { id: string }) => <IdForm action={unconfirmSettlement} id={id} label="確定を取り消す" />;
export const DeleteSettlementButton = ({ id }: { id: string }) => <IdForm action={deleteSettlement} id={id} label="消す" confirm="この精算を消しますか?" />;
