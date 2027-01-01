import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutForm } from "../../sign-out-form";
import { safePath } from "@/lib/paths";
import { getSessionState } from "@/lib/session";
import { MfaForm } from "./mfa-form";

export const metadata: Metadata = { title: "二段階認証" };

export default function MfaPage({ searchParams }: PageProps<"/mfa">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="text-2xl font-semibold">二段階認証</h1>
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Body({ searchParams }: Pick<PageProps<"/mfa">, "searchParams">) {
  const sp = await searchParams;
  const next = safePath(typeof sp.next === "string" ? sp.next : null);

  const s = await getSessionState();
  if (s.state === "ok") redirect(next);
  if (s.state === "needs-mfa-setup") redirect("/mfa/setup");
  if (s.state !== "needs-mfa") redirect("/login");

  return (
    <>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">{s.operator.email} でログインしています。認証アプリのコードを入力してください。</p>
      <MfaForm next={next} />
      <div className="mt-8">
        <SignOutForm label="別のアカウントでログインする" />
      </div>
    </>
  );
}
