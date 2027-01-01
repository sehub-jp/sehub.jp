import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { todayJst, yen } from "@/lib/contracts";
import { jpDate, monthLabel } from "@/lib/month";
import { getSupabase } from "@/lib/supabase";
import { CreateInvoiceForm } from "./invoice-forms";

export const metadata: Metadata = { title: "請求" };

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

type InvoiceRow = {
  id: string;
  month: string;
  status: "draft" | "issued" | "paid";
  invoice_number: string | null;
  issue_date: string | null;
  due_date: string | null;
  paid_date: string | null;
  total: number;
  clients: { name: string } | { name: string }[] | null;
};
type Ready = {
  id: string;
  month: string;
  amount: number;
  contracts: { client_id: string; clients: { name: string } | { name: string }[] | null } | { client_id: string; clients: { name: string } | { name: string }[] | null }[] | null;
};

export default function InvoicesPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </main>
  );
}

async function Body() {
  const { current } = await requireCompany();
  if (current.role === "member") {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">請求</h1>
        <p className="mt-2 text-sm text-muted-foreground">請求書は、オーナーと管理者だけが見られます。</p>
      </>
    );
  }
  const supabase = await getSupabase();
  const [invoices, settlements, lines] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, month, status, invoice_number, issue_date, due_date, paid_date, total, clients(name)")
      .eq("company_id", current.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("settlements")
      .select("id, month, amount, contracts(client_id, clients(name))")
      .eq("company_id", current.id)
      .eq("status", "confirmed"),
    supabase.from("invoice_lines").select("settlement_id").eq("company_id", current.id),
  ]);

  const today = todayJst();
  const invoiced = new Set(((lines.data ?? []) as { settlement_id: string }[]).map((l) => l.settlement_id));
  // 確定していて、まだ請求書に入っていない精算を、取引先・月ごとにまとめる。
  const groups = new Map<string, { clientId: string; clientName: string; month: string; count: number; amount: number }>();
  for (const s of (settlements.data ?? []) as unknown as Ready[]) {
    if (invoiced.has(s.id)) continue;
    const c = one(s.contracts);
    if (!c) continue;
    const key = `${c.client_id}|${s.month}`;
    const g = groups.get(key) ?? { clientId: c.client_id, clientName: one(c.clients)?.name ?? "—", month: s.month.slice(0, 7), count: 0, amount: 0 };
    g.count += 1;
    g.amount += s.amount;
    groups.set(key, g);
  }
  const ready = [...groups.values()].sort((a, b) => b.month.localeCompare(a.month) || a.clientName.localeCompare(b.clientName, "ja"));
  const rows = (invoices.data ?? []) as unknown as InvoiceRow[];
  const statusLabel = { draft: "下書き", issued: "発行済み", paid: "入金済み" } as const;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">請求</h1>
      <p className="mt-2 mb-8 max-w-2xl text-sm text-muted-foreground">確定した精算を、取引先・月ごとにまとめて請求書にします。発行すると内容が固定され、入金を記録できます。</p>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-medium">請求書にできる精算</h2>
        {ready.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            まだ請求していない、確定した精算はありません。
            <Link href="/settlements" className="ml-1 underline underline-offset-4">
              精算へ
            </Link>
          </p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {ready.map((g) => (
              <li key={`${g.clientId}-${g.month}`} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="text-sm">
                  <span className="font-medium">{g.clientName}</span>
                  <span className="ml-2 text-muted-foreground">
                    {monthLabel(g.month)}分 ・ {g.count} 件 ・ {yen(g.amount)}(税抜)
                  </span>
                </span>
                <CreateInvoiceForm clientId={g.clientId} month={g.month} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium">請求書</h2>
        {invoices.error ? (
          <p role="alert" className="text-sm text-(--ui-destructive)">
            一覧を取得できませんでした。
          </p>
        ) : rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">まだ請求書がありません。</p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {rows.map((i) => {
              const overdue = i.status === "issued" && i.due_date !== null && i.due_date < today;
              return (
                <li key={i.id}>
                  <Link href={`/invoices/${i.id}`} className="flex flex-col gap-1 py-3 hover:bg-muted sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-sm font-medium">
                        {one(i.clients)?.name ?? "—"} ・ {monthLabel(i.month.slice(0, 7))}分
                      </span>
                      <span className="text-xs text-muted-foreground">{i.invoice_number ? `請求書番号 ${i.invoice_number}` : "番号は発行時につきます"}</span>
                    </span>
                    <span className="flex flex-col gap-0.5 text-xs sm:items-end">
                      <span className="text-sm">{yen(i.total)}(税込)</span>
                      <span className={overdue ? "font-medium text-(--ui-destructive)" : "text-muted-foreground"}>
                        {statusLabel[i.status]}
                        {i.status === "issued" && i.due_date ? `・期限 ${jpDate(i.due_date)}${overdue ? "(過ぎています)" : ""}` : ""}
                        {i.status === "paid" && i.paid_date ? `・${jpDate(i.paid_date)}` : ""}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
