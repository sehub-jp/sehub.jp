import type { Metadata } from "next";
import { Account } from "./account";

export const metadata: Metadata = { title: "アカウント" };

export default function AccountPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="mb-8 text-2xl font-semibold">アカウント</h1>
      <Account />
    </main>
  );
}
