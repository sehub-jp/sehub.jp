import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { sections } from "@/lib/sections";
import { kindLabel, requireCompany, roleLabel } from "@/lib/company";
import { daysLeft, needsDecision, REMINDER_DAYS, todayJst, type RenewalPlan } from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "ホーム" };

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <p className="font-mono text-xs text-muted-foreground">admin.sehub.jp</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">管理画面</h1>
      <Suspense fallback={null}>
        <Greeting />
      </Suspense>
      <Suspense fallback={null}>
        <ContractAlerts />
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

type AlertRow = { id: string; title: string; start_date: string; end_date: string | null; renewal_plan: RenewalPlan; clients: { name: string } | { name: string }[] | null };

/** 満了が近いのに、更新の方針が「未定」の契約(更新の判断が必要なもの)。 */
async function ContractAlerts() {
  const { current } = await requireCompany();
  const supabase = await getSupabase();
  const today = todayJst();
  const { data } = await supabase
    .from("contracts")
    .select("id, title, start_date, end_date, renewal_plan, clients(name)")
    .eq("company_id", current.id)
    .eq("renewal_plan", "undecided")
    .not("end_date", "is", null)
    .gte("end_date", today)
    .order("end_date");
  const rows = ((data ?? []) as unknown as AlertRow[]).filter((c) => needsDecision(c, today));
  if (rows.length === 0) return null;
  return (
    <section aria-label="更新の判断が必要な契約" className="mt-8 border border-border p-4">
      <h2 className="text-sm font-medium text-(--ui-destructive)">更新の判断が必要な契約: {rows.length} 件</h2>
      <p className="mt-1 text-xs text-muted-foreground">満了まで {REMINDER_DAYS} 日以内で、更新の方針が「未定」です。</p>
      <ul className="mt-3 divide-y divide-border">
        {rows.slice(0, 5).map((c) => (
          <li key={c.id}>
            <Link href={`/contracts/${c.id}`} className="flex items-center justify-between gap-4 py-2 text-sm hover:bg-muted">
              <span className="min-w-0 truncate">
                {c.title}
                <span className="ml-2 text-xs text-muted-foreground">{(Array.isArray(c.clients) ? c.clients[0] : c.clients)?.name}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {c.end_date} ・ あと {daysLeft(c, today)} 日
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {rows.length > 5 && (
        <p className="mt-2 text-xs">
          <Link href="/contracts" className="underline underline-offset-4">
            すべて見る
          </Link>
        </p>
      )}
    </section>
  );
}
