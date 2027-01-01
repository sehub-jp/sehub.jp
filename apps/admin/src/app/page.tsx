import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { kindLabel, requireCompany, roleLabel } from "@/lib/company";
import { jpDate } from "@/lib/month";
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
      <Suspense fallback={null}>
        <OverdueInvoices />
      </Suspense>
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

type OverdueRow = { id: string; invoice_number: string | null; due_date: string; total: number; clients: { name: string } | { name: string }[] | null };

/** 支払期限を過ぎても、入金が記録されていない請求書(オーナー・管理者にだけ見える)。 */
async function OverdueInvoices() {
  const { current } = await requireCompany();
  if (current.role === "member") return null;
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("invoices")
    .select("id, invoice_number, due_date, total, clients(name)")
    .eq("company_id", current.id)
    .eq("status", "issued")
    .lt("due_date", todayJst())
    .order("due_date");
  const rows = (data ?? []) as unknown as OverdueRow[];
  if (rows.length === 0) return null;
  return (
    <section aria-label="入金が遅れている請求書" className="mt-8 border border-border p-4">
      <h2 className="text-sm font-medium text-(--ui-destructive)">支払期限を過ぎた請求書: {rows.length} 件</h2>
      <ul className="mt-3 divide-y divide-border">
        {rows.slice(0, 5).map((i) => (
          <li key={i.id}>
            <Link href={`/invoices/${i.id}`} className="flex items-center justify-between gap-4 py-2 text-sm hover:bg-muted">
              <span className="min-w-0 truncate">
                {(Array.isArray(i.clients) ? i.clients[0] : i.clients)?.name}
                <span className="ml-2 text-xs text-muted-foreground">{i.invoice_number}</span>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                期限 {jpDate(i.due_date)} ・ {new Intl.NumberFormat("ja-JP").format(i.total)} 円
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
