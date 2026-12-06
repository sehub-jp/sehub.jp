import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/header";
import { SignUpDone } from "./signup-done";

export const metadata: Metadata = {
  title: "登録が完了しました",
  robots: { index: false },
};

export default function SignUpDonePage() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
        <Suspense>
          <SignUpDone />
        </Suspense>
      </main>
    </>
  );
}
