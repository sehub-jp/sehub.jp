import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { sections } from "@/lib/sections";
import { kindLabel, requireCompany, roleLabel } from "@/lib/company";

export const metadata: Metadata = { title: "ホーム" };

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <p className="font-mono text-xs text-muted-foreground">admin.sehub.jp</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">管理画面</h1>
      <Suspense fallback={null}>
        <Greeting />
      </Suspense>
      <ul className="mt-10 grid gap-4 sm:grid-cols-2">
        {sections.map((s) => (
          <li key={s.slug} className="rounded-lg border border-border p-5">
            <h2 className="font-medium">
              <Link href={`/${s.slug}`} className="hover:underline">
                {s.title}
              </Link>
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
            <p className="mt-3 text-xs text-muted-foreground">準備中</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

async function Greeting() {
  // 会社が 1 つも無ければ、作成画面へ送られる。
  const { user, current } = await requireCompany();
  return (
    <div className="mt-3 text-sm text-muted-foreground">
      <p>
        {current.name}({kindLabel[current.kind]}・{roleLabel[current.role]})
      </p>
      <p>{user.email} でログインしています。</p>
    </div>
  );
}
