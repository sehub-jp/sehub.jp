"use client";

import { getSupabase } from "@sehub/auth/client";
import { loginUrl, safeNext } from "@sehub/auth/urls";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * OAuth・確認メールからの戻り先。URL の `?code=` は Supabase のクライアントが初期化時に
 * 自動で交換するので、ここではセッションができるのを待って元のページへ移動するだけ。
 */
export function Callback() {
  const params = useSearchParams();
  const next = params.get("next");
  const [error, setError] = useState<string | null>(params.get("error_description"));

  useEffect(() => {
    if (error) return;
    const supabase = getSupabase();
    if (!supabase) return setError("認証が設定されていません。");
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (sessionError || !data.session) {
        return setError(sessionError?.message ?? "ログインを完了できませんでした。もう一度お試しください。");
      }
      window.location.replace(safeNext(next));
    });
  }, [error, next]);

  if (error) {
    return (
      <>
        <p role="alert">{error}</p>
        <a href={loginUrl(next ?? undefined)} className="mt-4 underline">
          ログインページへ戻る
        </a>
      </>
    );
  }
  return <p role="status">ログインしています…</p>;
}
