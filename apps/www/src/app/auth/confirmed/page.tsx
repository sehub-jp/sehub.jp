import type { Metadata } from "next";
import { Confirmed } from "./confirmed";

export const metadata: Metadata = { title: "メールアドレスの確認" };

export default function ConfirmedPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="mb-8 text-2xl font-semibold">メールアドレスの確認</h1>
      <Confirmed />
    </main>
  );
}
