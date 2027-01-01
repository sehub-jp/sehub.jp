import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { engineerKindLabel, type EngineerKind } from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase";
import { DeleteForm } from "../../delete-form";
import { deleteEngineer } from "../actions";
import { EngineerForm } from "../engineer-form";

export const metadata: Metadata = { title: "技術者" };

type Row = { id: string; name: string; kind: EngineerKind; partner_name: string | null; note: string | null; active: boolean };

export default function EngineerPage({ params }: PageProps<"/engineers/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <Suspense fallback={null}>
        <Body params={params} />
      </Suspense>
    </main>
  );
}

async function Body({ params }: { params: PageProps<"/engineers/[id]">["params"] }) {
  const { id } = await params;
  const { current } = await requireCompany();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("engineers")
    .select("id, name, kind, partner_name, note, active")
    .eq("company_id", current.id)
    .eq("id", id)
    .maybeSingle();
  const e = data as Row | null;
  if (!e) notFound();
  const canEdit = current.role !== "member";
  return (
    <>
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">{e.name}</h1>
      {canEdit ? (
        <div className="flex flex-col gap-10">
          <EngineerForm
            key={e.id}
            id={e.id}
            defaults={{ name: e.name, kind: e.kind, partnerName: e.partner_name ?? "", note: e.note ?? "", active: e.active }}
          />
          <div className="max-w-sm">
            <DeleteForm action={deleteEngineer} id={e.id} confirm={`${e.name} を削除しますか?`} />
          </div>
        </div>
      ) : (
        <dl className="grid max-w-md grid-cols-[9rem_1fr] gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">区分</dt>
          <dd>{engineerKindLabel[e.kind]}</dd>
          <dt className="text-muted-foreground">協力会社名</dt>
          <dd>{e.partner_name ?? "—"}</dd>
          <dt className="text-muted-foreground">メモ</dt>
          <dd className="whitespace-pre-wrap">{e.note ?? "—"}</dd>
        </dl>
      )}
    </>
  );
}
