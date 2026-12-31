import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutForm } from "../sign-out-form";
import { safePath } from "@/lib/paths";
import { getSessionState, listPasskeys } from "@/lib/session";
import { PasskeyVerify } from "./passkey-verify";

export const metadata: Metadata = { title: "パスキーで確認" };

export default function MfaPage({ searchParams }: PageProps<"/mfa">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="text-2xl font-semibold">パスキーで確認</h1>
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

  const passkeys = await listPasskeys();

  return (
    <>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">
        {s.operator.email} でログインしています。
        {passkeys.length > 0
          ? "パスキーで確認してください。"
          : "登録されているパスキーがありません。データベースで、このユーザーの認証要素(auth.mfa_factors)を消して、登録し直してください。"}
      </p>
      {passkeys.length > 0 && <PasskeyVerify passkeys={passkeys} next={next} />}
      <div className="mt-8">
        <SignOutForm label="別のアカウントでログインする" />
      </div>
    </>
  );
}
