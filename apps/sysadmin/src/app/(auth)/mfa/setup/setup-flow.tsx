"use client";

import { useActionState } from "react";
import { AuthForm, FormError, OtpField, SubmitButton } from "@sehub/ui/auth-form";
import { confirmEnroll, startEnroll, type EnrollState } from "./actions";

export function SetupFlow() {
  const [enroll, start] = useActionState<EnrollState>(startEnroll, null);
  const [confirm, confirmAction] = useActionState(confirmEnroll, null);

  if (!enroll || !("factorId" in enroll)) {
    return (
      <AuthForm action={start}>
        <p className="text-sm text-muted-foreground">
          Google Authenticator、1Password などの認証アプリを用意してください。次の画面に出る QR コードを、アプリで読み取ります。
        </p>
        <FormError>{enroll?.error}</FormError>
        <SubmitButton>認証アプリを登録する</SubmitButton>
      </AuthForm>
    );
  }

  return (
    <div className="flex max-w-sm flex-col gap-6">
      <div>
        <p className="text-sm">1. 認証アプリで、この QR コードを読み取ります。</p>
        {/* Supabase が返す data URI の SVG。next/image で最適化する対象ではない。 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={enroll.qr} alt="認証アプリ用の QR コード" width={192} height={192} className="mt-3 border border-border bg-white p-2" />
        <p className="mt-3 text-xs text-muted-foreground">読み取れないときは、アプリにこのキーを手で入力します。</p>
        <p className="mt-1 font-mono text-sm break-all select-all">{enroll.secret}</p>
      </div>
      <AuthForm action={confirmAction}>
        <input type="hidden" name="factorId" value={enroll.factorId} />
        <OtpField label="2. アプリに出た 6 桁のコード" name="code" />
        <FormError>{confirm?.error}</FormError>
        <SubmitButton>登録を完了する</SubmitButton>
      </AuthForm>
    </div>
  );
}
