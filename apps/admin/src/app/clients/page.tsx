import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { getSupabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "取引先" };

type Row = { id: string; name: string; corporate_number: string | null; invoice_number: string | null; address: string | null };

export default function ClientsPage() {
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
  const canEdit = current.role !== "member";
  const supabase = await getSupabase();
  const { data, error } = await supabase
    .from("clients")
    .select("id, name, corporate_number, invoice_number, address")
    .eq("company_id", current.id)
    .order("name");
  const clients = (data ?? []) as Row[];
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">取引先</h1>
        {canEdit && (
          <Link href="/clients/new" className="border border-border px-3 py-1.5 text-sm hover:bg-muted">
            取引先を追加する
          </Link>
        )}
      </div>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">客先と協力会社です。契約と、あとで請求書に使います。</p>
      {error ? (
        <p role="alert" className="text-sm text-(--ui-destructive)">
          一覧を取得できませんでした。
        </p>
      ) : clients.length === 0 ? (
        <p className="text-sm text-muted-foreground">まだ取引先がありません。</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/clients/${c.id}`} className="flex flex-col gap-0.5 py-3 hover:bg-muted">
                <span className="text-sm font-medium">{c.name}</span>
                <span className="text-xs text-muted-foreground">
                  {[c.corporate_number, c.invoice_number, c.address].filter(Boolean).join(" ・ ") || "—"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
