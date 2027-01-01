import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { getSupabase } from "@/lib/supabase";
import { DeleteForm } from "../../delete-form";
import { ClientForm } from "../client-form";
import { deleteClient } from "../actions";

export const metadata: Metadata = { title: "取引先" };

type Row = { id: string; name: string; corporate_number: string | null; invoice_number: string | null; address: string | null; note: string | null };

export default function ClientPage({ params }: PageProps<"/clients/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <Suspense fallback={null}>
        <Body params={params} />
      </Suspense>
    </main>
  );
}

async function Body({ params }: { params: PageProps<"/clients/[id]">["params"] }) {
  const { id } = await params;
  const { current } = await requireCompany();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await getSupabase();
  const { data } = await supabase
    .from("clients")
    .select("id, name, corporate_number, invoice_number, address, note")
    .eq("company_id", current.id)
    .eq("id", id)
    .maybeSingle();
  const c = data as Row | null;
  if (!c) notFound();
  const canEdit = current.role !== "member";
  return (
    <>
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">{c.name}</h1>
      {canEdit ? (
        <div className="flex flex-col gap-10">
          <ClientForm
            key={c.id}
            id={c.id}
            defaults={{ name: c.name, corporateNumber: c.corporate_number ?? "", invoiceNumber: c.invoice_number ?? "", address: c.address ?? "", note: c.note ?? "" }}
          />
          <div className="max-w-sm">
            <DeleteForm action={deleteClient} id={c.id} confirm={`${c.name} を削除しますか?`} />
          </div>
        </div>
      ) : (
        <dl className="grid max-w-md grid-cols-[9rem_1fr] gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">法人番号</dt>
          <dd>{c.corporate_number ?? "—"}</dd>
          <dt className="text-muted-foreground">インボイス登録番号</dt>
          <dd>{c.invoice_number ?? "—"}</dd>
          <dt className="text-muted-foreground">住所</dt>
          <dd>{c.address ?? "—"}</dd>
          <dt className="text-muted-foreground">メモ</dt>
          <dd className="whitespace-pre-wrap">{c.note ?? "—"}</dd>
        </dl>
      )}
    </>
  );
}
