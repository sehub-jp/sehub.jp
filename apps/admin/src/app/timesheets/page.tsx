import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { contractKindLabel, todayJst, yen, type ContractKind } from "@/lib/contracts";
import { isMonth, monthEnd, monthLabel, monthStart, overlapsMonth, shiftMonth } from "@/lib/month";
import { trialSettlement, type Terms } from "@/lib/settlement";
import { getSupabase } from "@/lib/supabase";
import { HoursForm } from "./hours-form";

export const metadata: Metadata = { title: "稼働" };

type Row = {
  id: string;
  title: string;
  kind: ContractKind;
  start_date: string;
  end_date: string | null;
  clients: { name: string } | { name: string }[] | null;
  engineers: { name: string } | { name: string }[] | null;
  contract_terms: Terms | Terms[] | null;
};
type Sheet = { contract_id: string; hours: number; note: string | null };
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default function TimesheetsPage({ searchParams }: PageProps<"/timesheets">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/timesheets">["searchParams"] }) {
  const sp = await searchParams;
  const { current } = await requireCompany();
  const canEdit = current.role !== "member";
  const supabase = await getSupabase();
  const thisMonth = todayJst().slice(0, 7);
  const month = typeof sp.month === "string" && isMonth(sp.month) ? sp.month : thisMonth;

  const [contracts, sheets] = await Promise.all([
    supabase
      .from("contracts")
      .select(
        "id, title, kind, start_date, end_date, clients(name), engineers(name), contract_terms(unit_price, settlement_lower, settlement_upper, excess_rate, deduction_rate)",
      )
      .eq("company_id", current.id)
      .lte("start_date", monthEnd(month)),
    supabase.from("timesheets").select("contract_id, hours, note").eq("company_id", current.id).eq("month", monthStart(month)),
  ]);
  const rows = ((contracts.data ?? []) as unknown as Row[])
    .filter((c) => overlapsMonth(c, month))
    .sort((a, b) => (one(a.engineers)?.name ?? "").localeCompare(one(b.engineers)?.name ?? "", "ja") || a.title.localeCompare(b.title, "ja"));
  const byContract = new Map(((sheets.data ?? []) as Sheet[]).map((s) => [s.contract_id, s]));
  const entered = rows.filter((c) => byContract.has(c.id)).length;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">稼働</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">契約ごとの、月の合計稼働時間です。{canEdit ? "" : "入力できるのは、オーナーと管理者だけです。"}</p>

      <nav aria-label="月" className="mb-6 flex items-center gap-4 text-sm">
        <Link href={`/timesheets?month=${shiftMonth(month, -1)}`} className="border border-border px-3 py-1.5 hover:bg-muted">
          ← 前月
        </Link>
        <span className="min-w-28 text-center text-base font-medium">{monthLabel(month)}</span>
        <Link href={`/timesheets?month=${shiftMonth(month, 1)}`} className="border border-border px-3 py-1.5 hover:bg-muted">
          翌月 →
        </Link>
        {month !== thisMonth && (
          <Link href="/timesheets" className="text-muted-foreground underline underline-offset-4">
            今月へ
          </Link>
        )}
      </nav>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">この月に契約している人がいません。</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            入力済み {entered} / {rows.length} 件
            {entered < rows.length && <span className="ml-2 text-(--ui-destructive)">未入力が {rows.length - entered} 件あります</span>}
          </p>
          <ul className="divide-y divide-border border-y border-border">
            {rows.map((c) => {
              const sheet = byContract.get(c.id);
              const terms = one(c.contract_terms);
              const partial = c.start_date > monthStart(month) || (c.end_date !== null && c.end_date < monthEnd(month));
              const s = sheet && terms ? trialSettlement(Number(sheet.hours), terms) : null;
              return (
                <li key={c.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-start md:justify-between md:gap-8">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Link href={`/contracts/${c.id}`} className="text-sm font-medium hover:underline">
                      {one(c.engineers)?.name ?? "—"} ・ {c.title}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {one(c.clients)?.name ?? "—"} ・ {contractKindLabel[c.kind]}
                    </span>
                    {terms && (
                      <span className="text-xs text-muted-foreground">
                        精算幅 {terms.settlement_lower ?? "—"}〜{terms.settlement_upper ?? "—"} 時間 ・ {yen(terms.unit_price)}/月
                      </span>
                    )}
                    {partial && <span className="text-xs text-muted-foreground">月の途中で開始・終了する契約です(日割りは計算していません)。</span>}
                    {!sheet && <span className="text-xs text-(--ui-destructive)">未入力</span>}
                    {sheet && !canEdit && <span className="text-sm">{Number(sheet.hours)} 時間{sheet.note ? `(${sheet.note})` : ""}</span>}
                    {s && (
                      <span className="mt-1 text-xs text-muted-foreground">
                        試算(保存されません):{" "}
                        {s.kind === "within"
                          ? `精算幅の中 → ${yen(s.total)}`
                          : s.kind === "excess"
                            ? `${s.hours} 時間超過 × ${yen(s.rate)} = +${yen(s.adjustment)} → ${yen(s.total)}`
                            : `${s.hours} 時間不足 × ${yen(s.rate)} = −${yen(-s.adjustment)} → ${yen(s.total)}`}
                        (税抜・円未満切り捨て)
                      </span>
                    )}
                  </div>
                  {canEdit && (
                    <HoursForm
                      // 月・契約が変わったとき、または「未入力に戻した」とき、入力欄の値が前のまま残らないようにする。
                      key={`${c.id}-${month}-${sheet ? "in" : "out"}`}
                      contractId={c.id}
                      month={month}
                      hours={sheet ? String(Number(sheet.hours)) : ""}
                      note={sheet?.note ?? ""}
                      entered={Boolean(sheet)}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
