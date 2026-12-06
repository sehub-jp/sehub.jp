"use client";

import { Button } from "@sehub/ui/button";
import { Input } from "@sehub/ui/input";
import { authEnabled } from "@sehub/auth/client";
import { signInWithOAuth, signInWithPassword, signUpDoneUrl, signUpWithPassword } from "@sehub/auth/actions";
import { safeNext } from "@sehub/auth/urls";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";

function GoogleIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width="16" height="16">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
    </svg>
  );
}

function GitHubIcon() {
  return (
    <svg aria-hidden viewBox="0 0 16 16" width="16" height="16">
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8 .13c-4.42 0-8 3.6-8 8.07 0 3.57 2.3 6.58 5.47 7.65.4.08.55-.17.55-.39L6 13.96c-2.23.49-2.7-.95-2.7-.95-.35-.94-.88-1.18-.88-1.18-.73-.5.05-.5.05-.5.8.06 1.23.84 1.23.84.72 1.22 1.87.88 2.33.66.07-.52.28-.88.5-1.08-1.77-.19-3.64-.88-3.64-3.98 0-.88.32-1.6.82-2.16-.07-.2-.35-1.03.08-2.14 0 0 .68-.21 2.2.83a7.7 7.7 0 0 1 4 0c1.53-1.04 2.2-.83 2.2-.83.45 1.11.17 1.94.09 2.14.52.56.82 1.28.82 2.16 0 3.1-1.87 3.78-3.66 3.98.3.26.54.74.54 1.5v2.21c0 .22.14.47.54.4A8.1 8.1 0 0 0 16 8.2 8 8 0 0 0 8 .13"
      />
    </svg>
  );
}

type Status = { kind: "error" | "info"; text: string } | null;

export function LoginForm() {
  const router = useRouter();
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

  async function signUp() {
    setBusy(true);
    setStatus(null);
    const result = await signUpWithPassword(email, password, next);
    if (!result.ok) {
      setBusy(false);
      return setStatus({ kind: "error", text: result.error });
    }
    if (result.needsConfirmation) {
      router.push(`/signup/check-email?${new URLSearchParams({ email })}`);
    } else {
      const done = new URL(signUpDoneUrl(next));
      router.push(done.pathname + done.search);
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void run(() => signInWithPassword(email, password));
  }

  return (
    <div className="mt-8 flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Button
          disabled={busy}
          onClick={() => run(() => signInWithOAuth("google", next), { redirect: false })}
        >
          <GoogleIcon />
          Google で続ける
        </Button>
        <Button
          disabled={busy}
          onClick={() => run(() => signInWithOAuth("github", next), { redirect: false })}
        >
          <GitHubIcon />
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
            onClick={signUp}
          >
            新規登録
          </Button>
        </div>
      </form>
    </div>
  );
}
