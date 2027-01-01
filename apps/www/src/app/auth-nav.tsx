"use client";

import { useEffect, useState } from "react";
import { getSupabase } from "@sehub/auth/client";

/**
 * ヘッダーのログイン / アカウントのリンク。
 * 表示を切り替えるためだけに、ブラウザが持つセッションを見る(権限の判断には使わない。権限は DB が判断する)。
 */
export function AuthNav() {
  // undefined: 確認中(ちらつかないよう、何も出さない)
  const [loggedIn, setLoggedIn] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) {
      // 外部(Supabase)の状態を読み込む。未設定ならログインできない。
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoggedIn(false);
      return;
    }
    void supabase.auth.getSession().then(({ data }) => setLoggedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setLoggedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  if (loggedIn === undefined) return null;
  return (
    <a href={loggedIn ? "/account" : "/login"} className="text-muted-foreground transition-colors hover:text-foreground">
      {loggedIn ? "アカウント" : "ログイン"}
    </a>
  );
}
