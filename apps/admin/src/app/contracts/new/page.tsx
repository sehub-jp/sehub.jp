import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireCompany } from "@/lib/company";
import { getSupabase } from "@/lib/supabase";
import { ContractForm } from "../contract-form";

export const metadata: Metadata = { title: "契約を追加する" };

export default function NewContractPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">契約を追加する</h1>
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </main>
  );
}

async function Body() {
  const { current } = await requireCompany();
  if (current.role === "member") return <p className="text-sm text-muted-foreground">契約を追加できるのは、オーナーと管理者だけです。</p>;

  const supabase = await getSupabase();
  const [clients, engineers] = await Promise.all([
    supabase.from("clients").select("id, name").eq("company_id", current.id).order("name"),
    supabase.from("engineers").select("id, name").eq("company_id", current.id).eq("active", true).order("name"),
  ]);
  const c = (clients.data ?? []) as { id: string; name: string }[];
  const e = (engineers.data ?? []) as { id: string; name: string }[];

  if (c.length === 0 || e.length === 0) {
    return (
      <div className="flex max-w-xl flex-col gap-3 text-sm">
        <p>契約には、取引先と技術者が必要です。</p>
        <ul className="list-disc pl-5">
          {c.length === 0 && (
            <li>
              <Link href="/clients/new" className="underline underline-offset-4">
                取引先を追加する
              </Link>
            </li>
          )}
          {e.length === 0 && (
            <li>
              <Link href="/engineers/new" className="underline underline-offset-4">
                技術者を追加する
              </Link>
            </li>
          )}
        </ul>
      </div>
    );
  }

  return (
    <ContractForm
      clients={c.map((x) => ({ value: x.id, label: x.name }))}
      engineers={e.map((x) => ({ value: x.id, label: x.name }))}
      defaults={{
        title: "",
        clientId: c[0].id,
        engineerId: e[0].id,
        kind: "quasi_mandate",
        start: "",
        end: "",
        renewal: "undecided",
        unitPrice: "",
        lower: "",
        upper: "",
        excess: "",
        deduction: "",
        note: "",
      }}
    />
  );
}
