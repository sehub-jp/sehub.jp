"use client";

import { useState, useTransition } from "react";
import { getSupabase } from "@sehub/auth/client";
import { ActionButton, AuthForm, FormError, OtpField } from "@sehub/ui/auth-form";

/**
 * 認証アプリ(TOTP)のコードを確かめて、セッションを aal2 にする。
 * 認証アプリを登録しているアカウントは、パスキーの管理やパスワードの変更に aal2 が必要(Supabase の仕様)。
 */
export function MfaStepUp({ onVerified, children }: { onVerified: () => void | Promise<void>; children?: React.ReactNode }) {
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  function verify(formData: FormData) {
    setError(undefined);
    start(async () => {
      const supabase = getSupabase();
      const code = String(formData.get("code") ?? "").replace(/\s/g, "");
      if (!supabase || !/^\d{6}$/.test(code)) return setError("6 桁の数字を入力してください。");
      const { data } = await supabase.auth.mfa.listFactors();
      // 認証アプリを 2 台登録していると、どちらのコードかは分からない。登録済みのものを順に試す。
      for (const factor of data?.totp ?? []) {
        const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code });
        if (!error) return void (await onVerified());
        if (error.status === 429) return setError("試行が多すぎます。しばらくしてからもう一度お試しください。");
      }
      setError("コードが正しくありません。認証アプリに表示されている最新の 6 桁を入力してください。");
    });
  }

  return (
    <div>
      {children && <div className="mb-4 text-sm text-muted-foreground">{children}</div>}
      <AuthForm onSubmit={verify}>
        <OtpField label="認証コード" name="code" description="認証アプリに表示されている 6 桁の数字です。" />
        <FormError>{error}</FormError>
        <ActionButton type="submit" pending={pending}>
          確認する
        </ActionButton>
      </AuthForm>
    </div>
  );
}
