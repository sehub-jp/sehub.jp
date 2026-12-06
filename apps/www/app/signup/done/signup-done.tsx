"use client";

import { getSupabase } from "@sehub/auth/client";
import { loginUrl, safeNext } from "@sehub/auth/urls";
import { Button } from "@sehub/ui/button";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

export function SignUpDone() {
  const next = safeNext(useSearchParams().get("next"));
  // undefined = 確認中、null = ログインしていない(このページを直接開いた場合など)。
  const [email, setEmail] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return setEmail(null);
    supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? null));
  }, []);

  if (email === undefined) return <p role="status" className="text-sm">確認しています…</p>;

  if (email === null) {
    return (
      <>
        <h1 className="text-2xl font-semibold tracking-tight">ログインが必要です</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          登録を完了するには、確認メールのリンクを開くか、ログインしてください。
        </p>
        <Button className="mt-8 self-start" data-variant="solid" render={<a href={loginUrl(next)} />}>
          ログインページへ
        </Button>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">登録が完了しました</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{email}</span> でログインしています。
        ドキュメントとツールの両方で、同じアカウントを使えます。
      </p>
      <Button className="mt-8 self-start" data-variant="solid" render={<a href={next} />}>
        {next === "/" ? "トップページへ" : "元のページへ戻る"}
      </Button>
    </>
  );
}
