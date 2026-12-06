import type { Metadata } from "next";
import { Suspense } from "react";
import { Callback } from "./callback";

export const metadata: Metadata = {
  title: "ログイン中",
  robots: { index: false },
};

export default function CallbackPage() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16 text-sm">
      <Suspense>
        <Callback />
      </Suspense>
    </main>
  );
}
