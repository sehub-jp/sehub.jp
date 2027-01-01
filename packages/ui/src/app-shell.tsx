"use client";

import { Drawer, DrawerBackdrop, DrawerClose, DrawerContent, DrawerTitle, DrawerTrigger } from "@ui-sdk/react/drawer";
import { MenuIcon, XIcon } from "lucide-react";
import { useState, type ComponentType, type ReactNode } from "react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

export type ShellItem = {
  label: string;
  href: string;
  /** ラベルの左に出すアイコン(lucide-react など)。 */
  icon?: ReactNode;
};

type LinkComponent = ComponentType<{ href: string; className?: string; children?: ReactNode; "aria-current"?: "page" }>;

/** 今のページがこの項目か。トップ("/")は完全一致、それ以外は配下も含める。 */
function isActive(pathname: string, href: string) {
  if (!href.startsWith("/")) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * 管理画面(admin / sysadmin)共通の枠。広い画面では左に固定のサイドバー、狭い画面ではヘッダーのボタンから出るドロワー。
 * @param pathname 今のパス。アプリ側で `usePathname()` を読んで渡す(このパッケージは next に依存しない)。
 * @param linkComponent アプリ内の移動に使うリンク(`next/link`)。省略すると普通の `<a>`(ページを読み直す)。
 * @param title ロゴの横に出す名前(例: 管理画面)。
 * @param items 主なナビゲーション。
 * @param secondary 下に小さく並べるリンク(主サイトへ戻る、など)。
 * @param context ロゴの下、ナビの上に置くもの(今の会社の切り替えなど)。
 * @param account サイドバーの最下部に置くもの(ログイン中のユーザー、ログアウトなど)。
 */
export function AppShell({
  pathname,
  linkComponent: Link = "a" as unknown as LinkComponent,
  title,
  items,
  secondary = [],
  context,
  account,
  children,
}: {
  pathname: string;
  linkComponent?: LinkComponent;
  title: string;
  items: ShellItem[];
  secondary?: ShellItem[];
  context?: ReactNode;
  account?: ReactNode;
  children: ReactNode;
}) {
  // ドロワーが開いた時のパスを覚える。ページを移るとパスが変わり、自然に閉じた扱いになる(effect で閉じなくてよい)。
  const [openedAt, setOpenedAt] = useState<string | null>(null);

  const panel = () => {
    return (
      <div className="flex h-full min-h-0 flex-col gap-6 p-4">
        <Link href="/" className="flex items-center gap-2 px-2 font-semibold tracking-tight">
          <Logo />
          <span>SeHub.JP</span>
        </Link>
        {context}
        <nav aria-label={title} className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
          <p className="px-2 pb-1 text-xs text-muted-foreground">{title}</p>
          {items.map((item) => (
            <ShellLink key={item.href} item={item} active={isActive(pathname, item.href)} Link={Link} />
          ))}
        </nav>
        <div className="flex flex-col gap-3 border-t border-border pt-4">
          {secondary.length > 0 && (
            <ul className="flex flex-col gap-1 text-sm">
              {secondary.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-4"
                  >
                    {item.icon}
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          {account}
          <ThemeToggle />
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-full flex-1">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-border bg-background md:block print:hidden">{panel()}</aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur md:hidden print:hidden">
          <Drawer side="left" open={openedAt === pathname} onOpenChange={(open) => setOpenedAt(open ? pathname : null)}>
            <DrawerTrigger
              aria-label="メニューを開く"
              className="inline-flex size-9 items-center justify-center rounded-md border border-border [&_svg]:size-5"
            >
              <MenuIcon aria-hidden="true" />
            </DrawerTrigger>
            <DrawerBackdrop className="bg-black/30" />
            <DrawerContent className="h-full w-72 max-w-[85vw] border-r border-border bg-background">
              <DrawerTitle className="sr-only">メニュー</DrawerTitle>
              <DrawerClose
                aria-label="メニューを閉じる"
                className="absolute top-3 right-3 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground [&_svg]:size-4"
              >
                <XIcon aria-hidden="true" />
              </DrawerClose>
              {panel()}
            </DrawerContent>
          </Drawer>
          <span className="flex items-center gap-2 font-semibold tracking-tight">
            <Logo />
            SeHub.JP
            <span className="font-normal text-muted-foreground">{title}</span>
          </span>
        </header>
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}

function ShellLink({ item, active, Link }: { item: ShellItem; active: boolean; Link: LinkComponent }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm transition-colors [&_svg]:size-4 ${
        active ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
      }`}
    >
      {item.icon}
      {item.label}
    </Link>
  );
}
