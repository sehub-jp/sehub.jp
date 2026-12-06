"use client";

import type { User } from "@supabase/supabase-js";
import { useEffect, useState, type ComponentProps } from "react";
import { signOut } from "./actions";
import { authEnabled, getSupabase } from "./client";
import { loginUrl } from "./urls";

type Props = Omit<ComponentProps<"a">, "href" | "onClick" | "children"> & {
  loginLabel?: string;
  logoutLabel?: string;
};

/**
 * ヘッダー用のログイン / ログアウト。見た目は className で決める。
 * セッションはブラウザ側で読むため、ページ自体は静的なままにできる。
 * Supabase が未設定のときは何も表示しない。
 */
export function AuthButton({ loginLabel = "ログイン", logoutLabel = "ログアウト", ...props }: Props) {
  // undefined = 確認中(ちらつき防止のため何も出さない)、null = 未ログイン。
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [href, setHref] = useState(() => loginUrl());

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    setHref(loginUrl(window.location.href));
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!authEnabled || user === undefined) return null;

  if (user) {
    return (
      <a
        {...props}
        href={href}
        title={user.email ?? undefined}
        onClick={(event) => {
          event.preventDefault();
          void signOut();
        }}
      >
        {logoutLabel}
      </a>
    );
  }

  return (
    <a {...props} href={href}>
      {loginLabel}
    </a>
  );
}
