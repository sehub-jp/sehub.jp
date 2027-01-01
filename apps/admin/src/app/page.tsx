import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "ホーム" };

const sections = [
  { title: "契約", description: "契約の一覧と、更新の期限" },
  { title: "稼働", description: "稼働時間の入力と承認" },
  { title: "精算", description: "精算幅にもとづく精算" },
  { title: "請求", description: "適格請求書の発行と入金の確認" },
  { title: "メンバー", description: "会社に所属する人と権限" },
];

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
          <li key={s.title} className="rounded-lg border border-border p-5">
            <h2 className="font-medium">{s.title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>
            <p className="mt-3 text-xs text-muted-foreground">準備中</p>
          </li>
        ))}
      </ul>
    </main>
  );
}

async function Greeting() {
  const user = await requireUser();
  return <p className="mt-3 text-sm text-muted-foreground">{user.email} でログインしています。</p>;
}
