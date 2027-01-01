"use client";

import { useActionState } from "react";
import { AuthForm, FormError, SubmitButton, TextField } from "@sehub/ui/auth-form";
import { roleLabel, type CompanyRole } from "@/lib/company-labels";
import type { FormState } from "@/lib/form";
import { addMember, removeMember, setMemberRole } from "./actions";

const selectClass = "h-9 rounded-md border border-border bg-background px-2 text-sm";

export function AddMemberForm({ roles }: { roles: CompanyRole[] }) {
  const [state, action] = useActionState<FormState, FormData>(addMember, null);
  return (
    <AuthForm action={action}>
      <TextField
        label="メールアドレス"
        name="email"
        type="email"
        required
        maxLength={254}
        defaultValue={state?.values?.email}
        description="先にアカウントを作り、メールを確認済みの人だけ追加できます。"
      />
      <label className="flex flex-col gap-1 text-sm">
        <span className="font-medium">役割</span>
        <select name="role" defaultValue="member" className={selectClass}>
          {roles.map((r) => (
            <option key={r} value={r}>
              {roleLabel[r]}
            </option>
          ))}
        </select>
      </label>
      <FormError>{state?.error}</FormError>
      {state?.message && (
        <p role="status" className="text-sm">
          {state.message}
        </p>
      )}
      <SubmitButton>追加する</SubmitButton>
    </AuthForm>
  );
}

export function RoleForm({ userId, role }: { userId: string; role: CompanyRole }) {
  const [state, action] = useActionState<FormState, FormData>(setMemberRole, null);
  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="userId" value={userId} />
      <div className="flex items-center gap-2">
        <select name="role" defaultValue={role} aria-label="役割" className={selectClass}>
          {(["owner", "admin", "member"] as const).map((r) => (
            <option key={r} value={r}>
              {roleLabel[r]}
            </option>
          ))}
        </select>
        <SubmitButton variant="plain">変更</SubmitButton>
      </div>
      <FormError>{state?.error}</FormError>
    </form>
  );
}

export function RemoveMemberForm({ userId, label, confirm }: { userId: string; label: string; confirm: string }) {
  const [state, action] = useActionState<FormState, FormData>(removeMember, null);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <input type="hidden" name="userId" value={userId} />
      <SubmitButton variant="plain">{label}</SubmitButton>
      <FormError>{state?.error}</FormError>
    </form>
  );
}
