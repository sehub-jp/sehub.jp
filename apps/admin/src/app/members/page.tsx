import type { Metadata } from "next";
import { Suspense } from "react";
import { requireCompany, roleLabel, type CompanyRole } from "@/lib/company";
import { getSupabase } from "@/lib/supabase";
import { AddMemberForm, RemoveMemberForm, RoleForm } from "./forms";

export const metadata: Metadata = { title: "メンバー" };

type MemberRow = { user_id: string; email: string; role: CompanyRole; created_at: string };

export default function MembersPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">メンバー</h1>
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </main>
  );
}

async function Body() {
  const { user, current } = await requireCompany();
  const isOwner = current.role === "owner";
  const canManage = isOwner || current.role === "admin";

  if (!canManage) {
    return (
      <>
        <p className="mt-2 text-sm text-muted-foreground">
          {current.name} でのあなたの役割は「{roleLabel[current.role]}」です。メンバーの一覧は、オーナーと管理者だけが見られます。
        </p>
        <div className="mt-8 max-w-xs">
          <RemoveMemberForm userId={user.id} label="この会社から抜ける" confirm={`${current.name} から抜けますか?`} />
        </div>
      </>
    );
  }

  const supabase = await getSupabase();
  // 一覧(メールアドレス付き)も、DB の関数から取る(owner / admin だけが呼べる)。
  const { data, error } = await supabase.rpc("company_member_list", { p_company: current.id });
  const members = (data ?? []) as MemberRow[];

  return (
    <>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">{current.name} に所属している人です。</p>

      <section className="max-w-2xl">
        {error ? (
          <p role="alert" className="text-sm text-(--ui-destructive)">
            一覧を取得できませんでした。
          </p>
        ) : (
          <ul className="divide-y divide-border border-y border-border">
            {members.map((m) => {
              const self = m.user_id === user.id;
              // 管理者が外せるのは「メンバー」だけ。オーナーは誰でも外せる。
              const canRemove = self || isOwner || m.role === "member";
              return (
                <li key={m.user_id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="text-sm break-all">
                      {m.email}
                      {self && <span className="ml-2 text-xs text-muted-foreground">(あなた)</span>}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {roleLabel[m.role]} ・ {new Date(m.created_at).toLocaleDateString("ja-JP", { timeZone: "Asia/Tokyo" })} に追加
                    </p>
                  </div>
                  <div className="flex items-start gap-3">
                    {isOwner && <RoleForm key={`${m.user_id}-${m.role}`} userId={m.user_id} role={m.role} />}
                    {canRemove && (
                      <RemoveMemberForm
                        userId={m.user_id}
                        label={self ? "抜ける" : "外す"}
                        confirm={self ? `${current.name} から抜けますか?` : `${m.email} を外しますか?`}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="mt-10 max-w-sm">
        <h2 className="mb-3 text-sm font-medium">メンバーを追加する</h2>
        <AddMemberForm roles={isOwner ? ["member", "admin", "owner"] : ["member"]} />
      </section>
    </>
  );
}
