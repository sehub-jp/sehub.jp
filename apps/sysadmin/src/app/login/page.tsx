import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { safePath, withNext } from "@/lib/paths";
import { getSessionState } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "ログイン" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="text-2xl font-semibold">運営者ログイン</h1>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">運営者として登録されたアカウントだけが入れます。ログインのあと、認証アプリのコードが必要です。</p>
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const sp = await searchParams;
  const next = safePath(typeof sp.next === "string" ? sp.next : null);

  // すでに途中までログインしているなら、続きの画面へ。
  const s = await getSessionState();
  if (s.state === "ok") redirect(next);
  if (s.state === "needs-mfa") redirect(withNext("/mfa", next));
  if (s.state === "needs-mfa-setup") redirect(withNext("/mfa/setup", next));

  return <LoginForm next={next} />;
}
