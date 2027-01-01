import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignOutForm } from "../../../sign-out-form";
import { getSessionState } from "@/lib/session";
import { SetupFlow } from "./setup-flow";

export const metadata: Metadata = { title: "認証アプリの登録" };

export default function MfaSetupPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="text-2xl font-semibold">認証アプリの登録</h1>
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </main>
  );
}

async function Body() {
  const s = await getSessionState();
  if (s.state === "needs-mfa") redirect("/mfa");
  if (s.state !== "needs-mfa-setup" && s.state !== "ok") redirect("/login");

  return (
    <>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">
        {s.state === "ok"
          ? "予備の端末を追加します。端末をなくしたときのために、2 台に登録しておくことをおすすめします。"
          : "運営者のログインには、認証アプリのコードが必要です。最初に 1 回だけ登録します。"}
      </p>
      <SetupFlow />
      <div className="mt-8">
        {s.state === "ok" ? (
          <Link href="/" className="text-sm text-muted-foreground underline underline-offset-4">
            戻る
          </Link>
        ) : (
          <SignOutForm label="ログアウトする" />
        )}
      </div>
    </>
  );
}
