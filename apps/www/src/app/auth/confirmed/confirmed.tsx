"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@sehub/auth/client";

type State = "checking" | "signed-in" | "confirmed" | "failed";

/**
 * 確認メールのリンクの行き先。
 * Supabase が先にメールアドレスを確認済みにして、ここへ戻す。同じブラウザで登録を始めていれば、ここでログインまで済む
 * (URL の code をクライアントが自動で読む)。別の端末で開いた場合はログインはされないが、確認は済んでいる。
 * リンクの期限切れなどは、URL に error が付く。
 */
export function Confirmed() {
  const [state, setState] = useState<State>("checking");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search + "&" + window.location.hash.replace(/^#/, ""));
    if (params.get("error") || params.get("error_code")) {
      // URL の値で画面を切り替える(外部の状態の読み込み)。
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setState("failed");
      return;
    }
    const supabase = getSupabase();
    if (!supabase) return setState("confirmed");
    void supabase.auth.getSession().then(({ data }) => setState(data.session ? "signed-in" : "confirmed"));
  }, []);

  if (state === "checking") return <p className="text-sm text-muted-foreground">確認しています…</p>;
  if (state === "failed") {
    return (
      <div className="flex max-w-sm flex-col gap-3 text-sm">
        <p role="alert" className="text-(--ui-destructive)">
          確認できませんでした。リンクの期限が切れているか、すでに使われています。
        </p>
        <p className="text-muted-foreground">
          すでに確認済みの場合は、ログインできます。そうでなければ、もう一度登録してください。
        </p>
        <p>
          <Link href="/login" className="underline underline-offset-4">
            ログイン
          </Link>
          {" ・ "}
          <Link href="/signup" className="underline underline-offset-4">
            新規登録
          </Link>
        </p>
      </div>
    );
  }
  return (
    <div className="flex max-w-sm flex-col gap-3 text-sm">
      <p>メールアドレスを確認しました。{state === "signed-in" ? "ログインしています。" : "ログインしてください。"}</p>
      <p>
        <Link href={state === "signed-in" ? "/account" : "/login?next=/account"} className="underline underline-offset-4">
          {state === "signed-in" ? "アカウントへ" : "ログインする"}
        </Link>
      </p>
    </div>
  );
}
