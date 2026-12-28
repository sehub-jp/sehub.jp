import type { ReactNode } from "react";
import { Logo } from "./logo";

export type NavItem = { label: string; href: string };

/**
 * 3 つのサイト共通のヘッダー。
 * @param suffix ロゴの横に出す、サイトごとの名前(例: 管理画面)。
 * @param homeHref ロゴを押したときの行き先。
 * @param nav 右側のナビゲーション。
 * @param actions ナビの後ろに置くもの(ログインボタンなど)。
 */
export function SiteHeader({
  suffix,
  homeHref = "/",
  nav = [],
  actions,
}: {
  suffix?: string;
  homeHref?: string;
  nav?: NavItem[];
  actions?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-6">
        <a href={homeHref} className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          SeHub.JP
          {suffix && <span className="font-normal text-muted-foreground">{suffix}</span>}
        </a>
        <nav aria-label="メイン" className="flex items-center gap-5 text-sm text-muted-foreground">
          {nav.map(({ label, href }) => (
            <a key={href} href={href} className="text-muted-foreground transition-colors hover:text-foreground">
              {label}
            </a>
          ))}
          {actions}
        </nav>
      </div>
    </header>
  );
}
