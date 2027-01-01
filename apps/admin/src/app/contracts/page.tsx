import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import {
  contractKindLabel,
  daysLeft,
  needsDecision,
  phaseLabel,
  phaseOf,
  rangeLabel,
  renewalLabel,
  todayJst,
  yen,
  type ContractKind,
  type RenewalPlan,
} from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "契約" };

type Terms = { unit_price: number; settlement_lower: number | null; settlement_upper: number | null };
type Row = {
  id: string;
  title: string;
  kind: ContractKind;
  start_date: string;
  end_date: string | null;
  renewal_plan: RenewalPlan;
  clients: { name: string } | { name: string }[] | null;
  engineers: { name: string } | { name: string }[] | null;
  contract_terms: Terms | Terms[] | null;
};

const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default function ContractsPage({ searchParams }: PageProps<"/contracts">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <Suspense fallback={null}>
        <Body searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Body({ searchParams }: { searchParams: PageProps<"/contracts">["searchParams"] }) {
  const sp = await searchParams;
  const showEnded = sp.ended === "1";
  const { current } = await requireCompany();
  const canEdit = current.role !== "member";
  const supabase = await getSupabase();
  // 金額(contract_terms)は RLS で owner / admin にしか返らない。一般の所属員には null になる。
  const { data, error } = await supabase
    .from("contracts")
    .select(
      "id, title, kind, start_date, end_date, renewal_plan, clients(name), engineers(name), contract_terms(unit_price, settlement_lower, settlement_upper)",
    )
    .eq("company_id", current.id);
  const today = todayJst();
  const rank = { active: 0, upcoming: 1, ended: 2 } as const;
  const rows = ((data ?? []) as unknown as Row[])
    .map((c) => ({ c, phase: phaseOf(c, today) }))
    .filter(({ phase }) => showEnded || phase !== "ended")
    .sort(
      (a, b) =>
        rank[a.phase] - rank[b.phase] || (a.c.end_date ?? "9999-12-31").localeCompare(b.c.end_date ?? "9999-12-31") || a.c.title.localeCompare(b.c.title, "ja"),
    );

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">契約</h1>
        {canEdit && (
          <Link href="/contracts/new" className="border border-border px-3 py-1.5 text-sm hover:bg-muted">
            契約を追加する
          </Link>
        )}
      </div>
      <p className="mt-2 mb-4 text-sm text-muted-foreground">取引先との契約です。満了が近いものは、更新の方針を決めてください。</p>
      <p className="mb-6 text-sm">
        <Link href={showEnded ? "/contracts" : "/contracts?ended=1"} className="text-muted-foreground underline underline-offset-4">
          {showEnded ? "終了した契約を隠す" : "終了した契約も表示する"}
        </Link>
      </p>

      {error ? (
        <p role="alert" className="text-sm text-(--ui-destructive)">
          一覧を取得できませんでした。
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">契約がありません。</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {rows.map(({ c, phase }) => {
            const terms = one(c.contract_terms);
            const left = daysLeft(c, today);
            const alert = needsDecision(c, today);
            return (
              <li key={c.id}>
                <Link href={`/contracts/${c.id}`} className="flex flex-col gap-1 py-3 hover:bg-muted sm:flex-row sm:items-start sm:justify-between sm:gap-6">
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="text-sm font-medium">{c.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {one(c.clients)?.name ?? "—"} ・ {one(c.engineers)?.name ?? "—"} ・ {contractKindLabel[c.kind]}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {c.start_date} 〜 {c.end_date ?? "期間の定めなし"}
                    </span>
                  </span>
                  <span className="flex flex-col gap-0.5 text-xs sm:items-end">
                    <span className={alert ? "font-medium text-(--ui-destructive)" : "text-muted-foreground"}>
                      {phaseLabel[phase]}
                      {left !== null && left <= 60 ? `・あと ${left} 日` : ""}
                      {alert ? "・更新の方針が未定" : ""}
                    </span>
                    {phase !== "ended" && !alert && c.end_date && <span className="text-muted-foreground">更新: {renewalLabel[c.renewal_plan]}</span>}
                    {terms && (
                      <span className="text-muted-foreground">
                        {yen(terms.unit_price)}/月 ・ {rangeLabel(terms.settlement_lower, terms.settlement_upper)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
