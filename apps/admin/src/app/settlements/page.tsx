import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { todayJst, yen } from "@/lib/contracts";
import { isMonth, monthEnd, monthLabel, monthStart, overlapsMonth, shiftMonth } from "@/lib/month";
import { trialSettlement, type Terms } from "@/lib/settlement";
import { getSupabase } from "@/lib/supabase";
import { ConfirmButton, DeleteSettlementButton, SaveSettlementForm, UnconfirmButton } from "./settlement-forms";

export const metadata: Metadata = { title: "精算" };

type Row = {
  id: string;
  title: string;
  start_date: string;
  end_date: string | null;
  clients: { name: string } | { name: string }[] | null;
  engineers: { name: string } | { name: string }[] | null;
  contract_terms: Terms | Terms[] | null;
};
type Sheet = { contract_id: string; hours: number };
type Settlement = {
  id: string;
  contract_id: string;
  hours: number;
  unit_price: number;
  adjustment: number;
  manual_adjustment: number;
  manual_reason: string | null;
  amount: number;
  status: "draft" | "confirmed";
};
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
const signed = (n: number) => (n > 0 ? `+${yen(n)}` : n < 0 ? `−${yen(-n)}` : yen(0));

export default function SettlementsPage({ searchParams }: PageProps<"/settlements">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/settlements">["searchParams"] }) {
  const sp = await searchParams;
  const { current } = await requireCompany();
  const thisMonth = todayJst().slice(0, 7);
  const month = typeof sp.month === "string" && isMonth(sp.month) ? sp.month : shiftMonth(thisMonth, -1);

  if (current.role === "member") {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">精算</h1>
        <p className="mt-2 text-sm text-muted-foreground">精算は、オーナーと管理者だけが見られます。</p>
      </>
    );
  }

  const supabase = await getSupabase();
  const [contracts, sheets, settlements, lines] = await Promise.all([
    supabase
      .from("contracts")
      .select(
        "id, title, start_date, end_date, clients(name), engineers(name), contract_terms(unit_price, settlement_lower, settlement_upper, excess_rate, deduction_rate)",
      )
      .eq("company_id", current.id)
      .lte("start_date", monthEnd(month)),
    supabase.from("timesheets").select("contract_id, hours").eq("company_id", current.id).eq("month", monthStart(month)),
    supabase
      .from("settlements")
      .select("id, contract_id, hours, unit_price, adjustment, manual_adjustment, manual_reason, amount, status")
      .eq("company_id", current.id)
      .eq("month", monthStart(month)),
    supabase.from("invoice_lines").select("settlement_id, invoices(invoice_number, status)").eq("company_id", current.id),
  ]);

  const rows = ((contracts.data ?? []) as unknown as Row[])
    .filter((c) => overlapsMonth(c, month))
    .sort((a, b) => (one(a.engineers)?.name ?? "").localeCompare(one(b.engineers)?.name ?? "", "ja") || a.title.localeCompare(b.title, "ja"));
  const hoursOf = new Map(((sheets.data ?? []) as Sheet[]).map((s) => [s.contract_id, Number(s.hours)]));
  const settlementOf = new Map(((settlements.data ?? []) as unknown as Settlement[]).map((s) => [s.contract_id, s]));
  const invoicedAs = new Map(
    ((lines.data ?? []) as unknown as { settlement_id: string; invoices: { invoice_number: string | null; status: string } | { invoice_number: string | null; status: string }[] | null }[]).map(
      (l) => [l.settlement_id, one(l.invoices)],
    ),
  );
  const confirmed = rows.filter((c) => settlementOf.get(c.id)?.status === "confirmed").length;

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">精算</h1>
      <p className="mt-2 mb-6 max-w-2xl text-sm text-muted-foreground">
        稼働と契約の金額から、月ごとの請求額(税抜)を確定します。確定した精算を、請求書にまとめます。確定すると、そのときの単価・精算幅・時間が凍結されます。
      </p>

      <nav aria-label="月" className="mb-6 flex items-center gap-4 text-sm">
        <Link href={`/settlements?month=${shiftMonth(month, -1)}`} className="border border-border px-3 py-1.5 hover:bg-muted">
          ← 前月
        </Link>
        <span className="min-w-28 text-center text-base font-medium">{monthLabel(month)}</span>
        <Link href={`/settlements?month=${shiftMonth(month, 1)}`} className="border border-border px-3 py-1.5 hover:bg-muted">
          翌月 →
        </Link>
      </nav>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">この月に契約している人がいません。</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-muted-foreground">
            確定済み {confirmed} / {rows.length} 件
          </p>
          <ul className="divide-y divide-border border-y border-border">
            {rows.map((c) => {
              const terms = one(c.contract_terms);
              const hours = hoursOf.get(c.id);
              const s = settlementOf.get(c.id);
              const invoice = s ? invoicedAs.get(s.id) : null;
              const trial = hours !== undefined && terms ? trialSettlement(hours, terms) : null;
              // 下書きを作ったあとで、稼働や契約の金額が変わっていないか。
              const stale = s?.status === "draft" && (hours === undefined || s.hours !== hours || (terms !== null && s.unit_price !== terms.unit_price));
              return (
                <li key={c.id} className="flex flex-col gap-3 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium">
                      {one(c.engineers)?.name ?? "—"} ・ {c.title}
                    </span>
                    <span className="text-xs text-muted-foreground">{one(c.clients)?.name ?? "—"}</span>
                  </div>

                  {hours === undefined ? (
                    <p className="text-xs text-(--ui-destructive)">
                      稼働が未入力です。
                      <Link href={`/timesheets?month=${month}`} className="ml-1 underline underline-offset-4">
                        稼働を入力する
                      </Link>
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">稼働 {hours} 時間</p>
                  )}

                  {s ? (
                    <div className="flex flex-col gap-2 text-sm">
                      <dl className="grid max-w-md grid-cols-[10rem_1fr] gap-x-4 gap-y-1 text-xs">
                        <dt className="text-muted-foreground">月額単価</dt>
                        <dd>{yen(s.unit_price)}</dd>
                        <dt className="text-muted-foreground">精算幅による加減</dt>
                        <dd>{signed(s.adjustment)}</dd>
                        {s.manual_adjustment !== 0 && (
                          <>
                            <dt className="text-muted-foreground">手作業の加減</dt>
                            <dd>
                              {signed(s.manual_adjustment)}({s.manual_reason})
                            </dd>
                          </>
                        )}
                        <dt className="font-medium">請求額(税抜)</dt>
                        <dd className="font-medium">{yen(s.amount)}</dd>
                      </dl>
                      {stale && <p className="text-xs text-(--ui-destructive)">稼働か契約の金額が、この精算のあとで変わっています。計算し直してください。</p>}
                      {s.status === "confirmed" ? (
                        <div className="flex flex-wrap items-start gap-3">
                          <span className="text-xs">
                            確定済み{invoice ? `・請求書 ${invoice.invoice_number ?? "(下書き)"} に入っています` : ""}
                          </span>
                          {!invoice && <UnconfirmButton id={s.id} />}
                        </div>
                      ) : (
                        <div className="flex flex-col gap-3">
                          <SaveSettlementForm key={`${s.id}-${s.amount}`} contractId={c.id} month={month} manual={s.manual_adjustment} reason={s.manual_reason ?? ""} exists />
                          <div className="flex flex-wrap items-start gap-3">
                            <ConfirmButton id={s.id} />
                            <DeleteSettlementButton id={s.id} />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    trial && (
                      <div className="flex flex-col gap-2">
                        <p className="text-xs text-muted-foreground">
                          試算: {trial.kind === "within" ? "精算幅の中" : trial.kind === "excess" ? `${trial.hours} 時間超過 ${signed(trial.adjustment)}` : `${trial.hours} 時間不足 ${signed(trial.adjustment)}`}{" "}
                          → {yen(trial.total)}(税抜)
                        </p>
                        <SaveSettlementForm contractId={c.id} month={month} manual={0} reason="" exists={false} />
                      </div>
                    )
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
