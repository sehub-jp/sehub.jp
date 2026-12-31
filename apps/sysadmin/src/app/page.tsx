import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignOutForm } from "./sign-out-form";
import { listPasskeys, requireOperator } from "@/lib/session";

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
  // 運営者として(パスキーまで)ログインしていなければ、ここで該当の画面へ送られる。
  const operator = await requireOperator();
  const passkeys = await listPasskeys();

  return (
    <>
      <p className="mt-3 text-sm text-muted-foreground">{operator.email} でログインしています。</p>

      <section className="mt-10 max-w-xl">
        <h2 className="text-sm font-medium">パスキー</h2>
        <p className="mt-2 text-sm">登録済み: {passkeys.length} 件({passkeys.map((p) => p.name).join("、") || "なし"})</p>
        {passkeys.length < 2 && (
          <p className="mt-1 text-sm text-muted-foreground">
            端末をなくすとログインできなくなります。予備のパスキーをもう 1 つ登録しておくことをおすすめします。
          </p>
        )}
        <p className="mt-2 text-sm">
          <Link href="/mfa/setup" className="underline underline-offset-4">
            パスキーを追加する
          </Link>
        </p>
      </section>

      <div className="mt-10">
        <SignOutForm />
      </div>
    </>
  );
}
