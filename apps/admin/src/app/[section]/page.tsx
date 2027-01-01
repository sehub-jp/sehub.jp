import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { sections } from "@/lib/sections";
import { requireCompany } from "@/lib/company";

export function generateStaticParams() {
  return sections.map((s) => ({ section: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[section]">): Promise<Metadata> {
  const { section } = await params;
  return { title: sections.find((s) => s.slug === section)?.title };
}

export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  const found = sections.find((s) => s.slug === section);
  if (!found) notFound();
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">{found.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{found.description}</p>
      <p className="mt-8 text-sm text-muted-foreground">準備中です。</p>
      <Suspense fallback={null}>
        <Guard />
      </Suspense>
    </main>
  );
}

// ログインと会社の確認(未ログインなら主サイトのログイン画面へ、会社が無ければ作成画面へ)。ページの骨組みは先に出す。
async function Guard() {
  await requireCompany();
  return null;
}
