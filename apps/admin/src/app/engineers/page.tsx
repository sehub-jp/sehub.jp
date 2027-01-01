import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { engineerKindLabel, type EngineerKind } from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "技術者" };

type Row = { id: string; name: string; kind: EngineerKind; partner_name: string | null; active: boolean };

export default function EngineersPage() {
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
    .from("engineers")
    .select("id, name, kind, partner_name, active")
    .eq("company_id", current.id)
    .order("active", { ascending: false })
    .order("name");
  const engineers = (data ?? []) as Row[];
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">技術者</h1>
        {canEdit && (
          <Link href="/engineers/new" className="border border-border px-3 py-1.5 text-sm hover:bg-muted">
            技術者を追加する
          </Link>
        )}
      </div>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">契約に結ぶ人の名簿です。サイトのアカウントがなくても登録できます。</p>
      {error ? (
        <p role="alert" className="text-sm text-(--ui-destructive)">
          一覧を取得できませんでした。
        </p>
      ) : engineers.length === 0 ? (
        <p className="text-sm text-muted-foreground">まだ技術者がいません。</p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {engineers.map((e) => (
            <li key={e.id}>
              <Link href={`/engineers/${e.id}`} className="flex items-center justify-between gap-4 py-3 hover:bg-muted">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium">{e.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {engineerKindLabel[e.kind]}
                    {e.partner_name ? ` ・ ${e.partner_name}` : ""}
                  </span>
                </span>
                {!e.active && <span className="text-xs text-muted-foreground">候補に出さない</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
