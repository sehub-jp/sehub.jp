"use client";

import Link from "next/link";
import { useActionState } from "react";
import { FormError, SubmitButton } from "@sehub/ui/auth-form";
import type { FormState } from "@/lib/form";
import { createInvoice, deleteInvoice, issueInvoice, markPaid, unmarkPaid } from "./actions";

const field = "h-8 border border-(--ui-input) bg-background px-2 text-sm text-foreground";

export function CreateInvoiceForm({ clientId, month }: { clientId: string; month: string }) {
  const [state, action] = useActionState<FormState, FormData>(createInvoice, null);
  return (
    <form action={action} className="flex flex-col gap-1">
      <input type="hidden" name="clientId" value={clientId} />
      <input type="hidden" name="month" value={month} />
      <SubmitButton>請求書を作る</SubmitButton>
      <FormError>{state?.error}</FormError>
    </form>
  );
}

export function IssueForm({ id, issueDate, dueDate }: { id: string; issueDate: string; dueDate: string }) {
  const [state, action] = useActionState<FormState, FormData>(issueInvoice, null);
  const needsAddress = state?.error?.includes("住所が未設定");
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm("発行しますか?発行すると、番号がつき、内容が固定されます(消せなくなります)。")) e.preventDefault();
      }}
      className="flex flex-wrap items-end gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        発行日
        <input type="date" name="issueDate" required defaultValue={issueDate} className={field} />
      </label>
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        支払期限
        <input type="date" name="dueDate" required defaultValue={dueDate} className={field} />
      </label>
      <SubmitButton>発行する</SubmitButton>
      <div className="basis-full">
        <FormError>{state?.error}</FormError>
        {needsAddress && (
          <Link href="/company" className="text-xs underline underline-offset-4">
            会社の設定を開く
          </Link>
        )}
      </div>
    </form>
  );
}

export function PaidForm({ id, today }: { id: string; today: string }) {
  const [state, action] = useActionState<FormState, FormData>(markPaid, null);
  return (
    <form action={action} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="id" value={id} />
      <label className="flex flex-col gap-1 text-xs text-muted-foreground">
        入金日
        <input type="date" name="paidDate" required defaultValue={today} className={field} />
      </label>
      <SubmitButton>入金済みにする</SubmitButton>
      <div className="basis-full">
        <FormError>{state?.error}</FormError>
      </div>
    </form>
  );
}

function IdForm({
  action,
  id,
  label,
  confirm,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  id: string;
  label: string;
  confirm?: string;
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
      <SubmitButton variant="plain">{label}</SubmitButton>
      <FormError>{state?.error}</FormError>
    </form>
  );
}

export const UnpaidButton = ({ id }: { id: string }) => <IdForm action={unmarkPaid} id={id} label="入金を取り消す" confirm="入金の記録を取り消しますか?" />;
export const DeleteInvoiceButton = ({ id }: { id: string }) => (
  <IdForm action={deleteInvoice} id={id} label="下書きを消す" confirm="この下書きを消しますか?(精算は「まだ請求していない」に戻ります)" />
);

/** ブラウザの印刷(「PDF として保存」もここから)。 */
export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="border border-border px-3 py-1.5 text-sm hover:bg-muted">
      印刷 / PDF として保存
    </button>
  );
}
