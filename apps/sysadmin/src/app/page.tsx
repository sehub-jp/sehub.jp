import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutForm } from "./sign-out-form";
import { requireOperator } from "@/lib/session";
import { getSupabase } from "@/lib/supabase";

export const metadata: Metadata = { title: "運営管理画面" };

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <p className="font-mono text-xs text-muted-foreground">sysadmin.sehub.jp</p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">運営管理画面</h1>
      <Suspense fallback={null}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

async function Dashboard() {
  // 運営者として(二段階認証まで)ログインしていなければ、ここで該当の画面へ送られる。
  const operator = await requireOperator();
  const supabase = await getSupabase();
  const { data: factors } = await supabase.auth.mfa.listFactors();
  const devices = factors?.totp.length ?? 0;

  return (
    <>
      <p className="mt-3 text-sm text-muted-foreground">{operator.email} でログインしています。</p>

      <section className="mt-10 max-w-xl">
        <h2 className="text-sm font-medium">二段階認証</h2>
        <p className="mt-2 text-sm">認証アプリ: {devices} 台を登録済み</p>
        {devices < 2 && (
          <p className="mt-1 text-sm text-muted-foreground">
            端末をなくすとログインできなくなります。予備にもう 1 台登録しておくことをおすすめします。
          </p>
        )}
        <p className="mt-2 text-sm">
          <Link href="/mfa/setup" className="underline underline-offset-4">
            認証アプリを追加する
          </Link>
        </p>
      </section>

      <section className="mt-10 max-w-xl">
        <h2 className="text-sm font-medium">運営者</h2>
        <p className="mt-2 text-sm">
          <Link href="/operators" className="underline underline-offset-4">
            運営者を管理する
          </Link>
        </p>
      </section>

      <div className="mt-10">
        <SignOutForm />
      </div>
    </>
  );
}
