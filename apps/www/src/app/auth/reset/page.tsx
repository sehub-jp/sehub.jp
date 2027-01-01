import type { Metadata } from "next";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "新しいパスワード" };

export default function ResetPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="mb-8 text-2xl font-semibold">新しいパスワード</h1>
      <ResetForm />
    </main>
  );
}
