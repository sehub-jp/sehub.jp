import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { contractKindLabel, rangeLabel, renewalLabel, yen, type ContractKind, type RenewalPlan } from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase";
import { DeleteForm } from "../../delete-form";
import { deleteContract } from "../actions";
import { ContractForm } from "../contract-form";

export const metadata: Metadata = { title: "契約" };

type Terms = {
  unit_price: number;
  settlement_lower: number | null;
  settlement_upper: number | null;
  excess_rate: number | null;
  deduction_rate: number | null;
};
type Row = {
  id: string;
  title: string;
  client_id: string;
  engineer_id: string;
  kind: ContractKind;
  start_date: string;
  end_date: string | null;
  renewal_plan: RenewalPlan;
  note: string | null;
  clients: { name: string } | { name: string }[] | null;
  engineers: { name: string } | { name: string }[] | null;
  contract_terms: Terms | Terms[] | null;
};
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default function ContractPage({ params }: PageProps<"/contracts/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <Suspense fallback={null}>
        <Body params={params} />
      </Suspense>
    </main>
  );
}

async function Body({ params }: { params: PageProps<"/contracts/[id]">["params"] }) {
  const { id } = await params;
  const { current } = await requireCompany();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("contracts")
    .select(
      "id, title, client_id, engineer_id, kind, start_date, end_date, renewal_plan, note, clients(name), engineers(name), contract_terms(unit_price, settlement_lower, settlement_upper, excess_rate, deduction_rate)",
    )
    .eq("company_id", current.id)
    .eq("id", id)
    .maybeSingle();
  const c = data as unknown as Row | null;
  if (!c) notFound();
  const terms = one(c.contract_terms);
  const canEdit = current.role !== "member";

  if (!canEdit) {
    return (
      <>
        <h1 className="mb-8 text-2xl font-semibold tracking-tight">{c.title}</h1>
        <dl className="grid max-w-md grid-cols-[9rem_1fr] gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">取引先</dt>
          <dd>{one(c.clients)?.name ?? "—"}</dd>
          <dt className="text-muted-foreground">技術者</dt>
          <dd>{one(c.engineers)?.name ?? "—"}</dd>
          <dt className="text-muted-foreground">契約の種類</dt>
          <dd>{contractKindLabel[c.kind]}</dd>
          <dt className="text-muted-foreground">期間</dt>
          <dd>
            {c.start_date} 〜 {c.end_date ?? "期間の定めなし"}
          </dd>
          <dt className="text-muted-foreground">更新の方針</dt>
          <dd>{renewalLabel[c.renewal_plan]}</dd>
          <dt className="text-muted-foreground">メモ</dt>
          <dd className="whitespace-pre-wrap">{c.note ?? "—"}</dd>
        </dl>
        <p className="mt-6 text-xs text-muted-foreground">金額は、オーナーと管理者だけが見られます。</p>
      </>
    );
  }

  const [clients, engineers] = await Promise.all([
    supabase.from("clients").select("id, name").eq("company_id", current.id).order("name"),
    // 候補に出さない技術者も、この契約で使っているものは選べるようにする。
    supabase.from("engineers").select("id, name, active").eq("company_id", current.id).order("name"),
  ]);
  const clientChoices = ((clients.data ?? []) as { id: string; name: string }[]).map((x) => ({ value: x.id, label: x.name }));
  const engineerChoices = ((engineers.data ?? []) as { id: string; name: string; active: boolean }[])
    .filter((x) => x.active || x.id === c.engineer_id)
    .map((x) => ({ value: x.id, label: x.name }));

  const n = (v: number | null) => (v === null ? "" : String(v));
  return (
    <>
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">{c.title}</h1>
      {terms && (
        <p className="mb-8 text-sm text-muted-foreground">
          {yen(terms.unit_price)}/月 ・ {rangeLabel(terms.settlement_lower, terms.settlement_upper)}
        </p>
      )}
      <div className="flex flex-col gap-10">
        <ContractForm
          key={c.id}
          id={c.id}
          clients={clientChoices}
          engineers={engineerChoices}
          defaults={{
            title: c.title,
            clientId: c.client_id,
            engineerId: c.engineer_id,
            kind: c.kind,
            start: c.start_date,
            end: c.end_date ?? "",
            renewal: c.renewal_plan,
            unitPrice: terms ? String(terms.unit_price) : "",
            lower: n(terms?.settlement_lower ?? null),
            upper: n(terms?.settlement_upper ?? null),
            excess: n(terms?.excess_rate ?? null),
            deduction: n(terms?.deduction_rate ?? null),
            note: c.note ?? "",
          }}
        />
        <div className="max-w-sm">
          <DeleteForm action={deleteContract} id={c.id} confirm={`「${c.title}」を削除しますか?`} />
        </div>
      </div>
    </>
  );
}
