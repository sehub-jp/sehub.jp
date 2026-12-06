"use client";

import { Button } from "@sehub/ui/button";
import { Input } from "@sehub/ui/input";
import { authEnabled } from "@sehub/auth/client";
import { signInWithOAuth, signInWithPassword, signUpWithPassword } from "@sehub/auth/actions";
import { safeNext } from "@sehub/auth/urls";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

type Status = { kind: "error" | "info"; text: string } | null;

export function LoginForm() {
  const next = useSearchParams().get("next");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status>(null);

  if (!authEnabled) {
    return (
      <p className="mt-8 border border-border p-4 text-sm text-muted-foreground">
        認証がまだ設定されていません(環境変数 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)。
      </p>
    );
  }

  const goNext = () => window.location.assign(safeNext(next));

  async function run(action: () => ReturnType<typeof signInWithPassword>, { redirect = true } = {}) {
    setBusy(true);
    setStatus(null);
    const result = await action();
    setBusy(false);
    if (!result.ok) return setStatus({ kind: "error", text: result.error });
    if (result.message) return setStatus({ kind: "info", text: result.message });
    if (redirect) goNext();
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(() => signInWithPassword(email, password));
  }

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button disabled={busy} onClick={() => run(() => signInWithOAuth("google", next), { redirect: false })}>
          Google で続ける
        </Button>
        <Button disabled={busy} onClick={() => run(() => signInWithOAuth("github", next), { redirect: false })}>
          GitHub で続ける
        </Button>
      </div>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        またはメールアドレスで
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          メールアドレス
          <Input
            type="email"
            autoComplete="email"
            required
            value={email}
            onValueChange={setEmail}
            placeholder="you@example.com"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          パスワード
          <Input
            type="password"
            autoComplete="current-password"
            required
            minLength={6}
            value={password}
            onValueChange={setPassword}
          />
        </label>

        {status && (
          <p role={status.kind === "error" ? "alert" : "status"} className="text-sm">
            {status.text}
          </p>
        )}

        <div className="mt-1 flex gap-3">
          <Button type="submit" data-variant="solid" disabled={busy}>
            ログイン
          </Button>
          <Button
            type="button"
            disabled={busy}
            onClick={() => run(() => signUpWithPassword(email, password, next))}
          >
            新規登録
          </Button>
        </div>
      </form>
    </div>
  );
}
