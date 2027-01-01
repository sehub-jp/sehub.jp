"use client";

import { useActionState } from "react";
import { FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { deleteTimesheet, saveTimesheet } from "./actions";

/** 1 つの契約の、ある月の稼働を入れる(入力済みなら上書き)。 */
export function HoursForm({ contractId, month, hours, note, entered }: { contractId: string; month: string; hours: string; note: string; entered: boolean }) {
  const [state, save] = useActionState<FormState, FormData>(saveTimesheet, null);
  const [delState, remove] = useActionState<FormState, FormData>(deleteTimesheet, null);
  const v = state?.values;
  return (
    <div className="flex flex-col gap-2">
      <form action={save} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="contractId" value={contractId} />
        <input type="hidden" name="month" value={month} />
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          合計(時間)
          <input
            name="hours"
            inputMode="decimal"
            required
            maxLength={6}
            defaultValue={v?.hours ?? hours}
            className="h-8 w-24 border border-(--ui-input) bg-background px-2 text-sm text-foreground"
          />
        </label>
        <label className="flex min-w-32 flex-1 flex-col gap-1 text-xs text-muted-foreground">
          メモ(任意)
          <input
            name="note"
            maxLength={500}
            defaultValue={v?.note ?? note}
            className="h-8 border border-(--ui-input) bg-background px-2 text-sm text-foreground"
          />
        </label>
        <SubmitButton>{entered ? "更新" : "保存"}</SubmitButton>
      </form>
      {entered && (
        <form action={remove} className="self-start">
          <input type="hidden" name="contractId" value={contractId} />
          <input type="hidden" name="month" value={month} />
          <SubmitButton variant="plain">未入力に戻す</SubmitButton>
        </form>
      )}
      <FormError>{state?.error ?? delState?.error}</FormError>
      {state?.message && (
        <p role="status" className="text-xs">
          {state.message}
        </p>
      )}
    </div>
  );
}
