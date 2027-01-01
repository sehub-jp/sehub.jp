import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";
import { NewCompanyForm } from "./new-company-form";

export const metadata: Metadata = { title: "会社を作る" };

export default function NewCompanyPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">会社を作る</h1>
      <p className="mt-2 mb-8 max-w-xl text-sm text-muted-foreground">
        個人事業主も法人も、同じ「会社」として扱います。作った人がオーナーになり、あとからメンバーを追加できます。
      </p>
      <Suspense fallback={null}>
        <Guard />
      </Suspense>
      <NewCompanyForm />
    </main>
  );
}

// ログインの確認(未ログインなら主サイトのログイン画面へ)。
async function Guard() {
  await requireUser();
  return null;
}
