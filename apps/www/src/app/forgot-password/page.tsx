import type { Metadata } from "next";
import { ForgotForm } from "./forgot-form";

export const metadata: Metadata = { title: "パスワードの再設定" };

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="text-2xl font-semibold">パスワードの再設定</h1>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">登録したメールアドレスに、再設定のリンクを送ります。</p>
      <ForgotForm />
    </main>
  );
}
