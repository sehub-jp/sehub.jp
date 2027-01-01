import type { Metadata } from "next";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { EngineerForm } from "../engineer-form";

export const metadata: Metadata = { title: "技術者を追加する" };

export default function NewEngineerPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">技術者を追加する</h1>
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </main>
  );
}

async function Body() {
  const { current } = await requireCompany();
  if (current.role === "member") return <p className="text-sm text-muted-foreground">技術者を追加できるのは、オーナーと管理者だけです。</p>;
  return <EngineerForm defaults={{ name: "", kind: "employee", partnerName: "", note: "", active: true }} />;
}
