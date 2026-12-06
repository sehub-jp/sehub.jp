import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "ログイン",
  robots: { index: false },
};

export default function LoginPage() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
        <h1 className="text-2xl font-semibold tracking-tight">ログイン</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          ひとつのアカウントで、ドキュメントとツールの両方にログインできます。
        </p>
        <Suspense>
          <LoginForm />
        </Suspense>
      </main>
    </>
  );
}
