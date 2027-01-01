import type { Metadata } from "next";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "新規登録" };

export default function SignupPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="text-2xl font-semibold">新規登録</h1>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">メールアドレスとパスワードで登録します。確認メールのリンクを開くと、登録が完了します。</p>
      <SignupForm />
    </main>
  );
}
