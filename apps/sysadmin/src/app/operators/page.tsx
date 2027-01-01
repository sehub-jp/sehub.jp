import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireOperator } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";
import { AddOperatorForm } from "./add-form";
import { RemoveOperatorForm } from "./remove-form";

type OperatorRow = { user_id: string; email: string; note: string | null; created_at: string };

export const metadata: Metadata = { title: "運営者の管理" };

export default function OperatorsPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <h1 className="text-2xl font-semibold">運営者の管理</h1>
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </main>
  );
}

async function Body() {
  // 運営者として(二段階認証まで)ログインしていなければ、ここで該当の画面へ送られる。
  const me = await requireOperator();
  const supabase = await getSupabase();
  // 一覧も DB の関数(運営者だけが呼べる)から取る。
  const { data, error } = await supabase.rpc("platform_admin_list");
  const operators = (data ?? []) as OperatorRow[];

  return (
    <>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">
        sysadmin に入れる人です。追加・削除は記録(audit_log)に残ります。全員が認証アプリでの二段階認証を通る必要があります。
      </p>

      <section className="max-w-xl">
        <h2 className="text-sm font-medium">いまの運営者</h2>
        {error ? (
          <p role="alert" className="mt-3 text-sm text-(--ui-destructive)">
            一覧を取得できませんでした。
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {operators.map((o) => (
              <li key={o.user_id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-sm break-all">
                    {o.email}
                    {o.user_id === me.id && <span className="ml-2 text-xs text-muted-foreground">(あなた)</span>}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {o.note ? `${o.note} ・ ` : ""}
                    {new Date(o.created_at).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" })} に追加
                  </p>
                </div>
                {o.user_id !== me.id && <RemoveOperatorForm userId={o.user_id} email={o.email} />}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10 max-w-sm">
        <h2 className="mb-3 text-sm font-medium">運営者を追加する</h2>
        <AddOperatorForm />
      </section>

      <div className="mt-10">
        <Link href="/" className="text-sm text-muted-foreground underline underline-offset-4">
          戻る
        </Link>
      </div>
    </>
  );
}
