import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { CheckEmail } from "./check-email";

export const metadata: Metadata = {
  title: "確認メールを送信しました",
  robots: { index: false },
};

export default function CheckEmailPage() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
        <Suspense>
          <CheckEmail />
        </Suspense>
      </main>
    </>
  );
}
