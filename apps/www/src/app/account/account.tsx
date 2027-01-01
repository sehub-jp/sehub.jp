"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { getSupabase } from "@sehub/auth/client";
import {
  ActionButton,
  AuthForm,
  FormError,
  OtpField,
} from "@sehub/ui/auth-form";

type Passkey = {
  id: string;
  friendly_name?: string | null;
  created_at?: string;
};

export function Account() {
  const [email, setEmail] = useState<string | null | undefined>(undefined);
  const [passkeys, setPasskeys] = useState<Passkey[]>([]);
  const [needsMfa, setNeedsMfa] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  const load = useCallback(async () => {
    const supabase = getSupabase();
    // getUser() は認証サーバーに問い合わせて確かめる。
    const { data } = (await supabase?.auth.getUser()) ?? {
      data: { user: null },
    };
    setEmail(data.user?.email ?? null);
    if (data.user) {
      // 認証アプリを登録しているアカウントは、パスキーの管理に aal2(認証アプリのコードを通したセッション)が必要。
      const { data: aal } =
        (await supabase?.auth.mfa.getAuthenticatorAssuranceLevel()) ?? {
          data: null,
        };
      const mfaRequired =
        aal?.currentLevel === "aal1" && aal?.nextLevel === "aal2";
      setNeedsMfa(mfaRequired);
      if (mfaRequired) return;
      const list = await supabase?.auth.passkey.list();
      setPasskeys((list?.data as Passkey[] | null | undefined) ?? []);
    }
  }, []);

  useEffect(() => {
    // 画面を開いたときに、現在のログイン状態を外部(Supabase)から読み込む。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function register() {
    setError(undefined);
    start(async () => {
      const { error } = (await getSupabase()?.auth.registerPasskey()) ?? {
        error: new Error("unavailable"),
      };
      if (error) {
        // 原因の切り分け用。エラーの種類と文面だけで、秘密の値は含まない。
        console.error("registerPasskey failed", error);
        const e = error as {
          name?: string;
          code?: string;
          status?: number;
          message?: string;
        };
        const detail = [e.name, e.code, e.status, e.message]
          .filter(Boolean)
          .join(" / ");
        return setError(
          `パスキーを登録できませんでした(キャンセルされた可能性があります)。詳細: ${detail}`
        );
      }
      await load();
    });
  }

  function verifyMfa(formData: FormData) {
    setError(undefined);
    start(async () => {
      const supabase = getSupabase();
      const code = String(formData.get("code") ?? "").replace(/\s/g, "");
      if (!supabase || !/^\d{6}$/.test(code))
        return setError("6 桁の数字を入力してください。");
      const { data } = await supabase.auth.mfa.listFactors();
      // 認証アプリを 2 台登録していると、どちらのコードかは分からない。登録済みのものを順に試す。
      for (const factor of data?.totp ?? []) {
        const { error } = await supabase.auth.mfa.challengeAndVerify({
          factorId: factor.id,
          code,
        });
        if (!error) return void (await load());
        if (error.status === 429)
          return setError(
            "試行が多すぎます。しばらくしてからもう一度お試しください。"
          );
      }
      setError(
        "コードが正しくありません。認証アプリに表示されている最新の 6 桁を入力してください。"
      );
    });
  }

  function signOut() {
    start(async () => {
      await getSupabase()?.auth.signOut();
      await load();
    });
  }

  if (email === undefined) return null;
  if (email === null) {
    return (
      <p className="text-sm">
        ログインしていません。{" "}
        <Link
          href="/login?next=/account"
          className="underline underline-offset-4"
        >
          ログインする
        </Link>
      </p>
    );
  }

  return (
    <div className="flex max-w-sm flex-col gap-6">
      <p className="text-sm">{email} でログインしています。</p>
      {needsMfa ? (
        <section>
          <h2 className="text-sm font-medium">パスキー</h2>
          <p className="mt-2 mb-4 text-sm text-muted-foreground">
            このアカウントは認証アプリを登録しています。パスキーを管理するには、認証アプリのコードを入力してください。
          </p>
          <AuthForm onSubmit={verifyMfa}>
            <OtpField
              label="認証コード"
              name="code"
              description="認証アプリに表示されている 6 桁の数字です。"
            />
            <FormError>{error}</FormError>
            <ActionButton type="submit" pending={pending}>
              確認する
            </ActionButton>
          </AuthForm>
        </section>
      ) : (
        <section>
          <h2 className="text-sm font-medium">パスキー</h2>
          <p className="mt-2 text-sm">登録済み: {passkeys.length} 件</p>
          {passkeys.length === 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              登録すると、次からパスワードなしでログインできます。
            </p>
          )}
          <div className="mt-3 flex flex-col gap-3">
            <FormError>{error}</FormError>
            <ActionButton onClick={register} pending={pending}>
              パスキーを登録する
            </ActionButton>
          </div>
        </section>
      )}
      <ActionButton onClick={signOut} pending={pending} variant="plain">
        ログアウト
      </ActionButton>
    </div>
  );
}
