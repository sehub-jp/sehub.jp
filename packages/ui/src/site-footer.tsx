import type { NavItem } from "./site-header";
import { ThemeToggle } from "./theme-toggle";

/**
 * 3 つのサイト共通のフッター。
 * @param copyright 著作権表記に出す文字列(例: `sehub.jp`)。
 * @param links プライバシーポリシーなどのリンク。
 */
export function SiteFooter({ copyright, links = [] }: { copyright: string; links?: NavItem[] }) {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span>© {copyright}</span>
          {links.map(({ label, href }) => (
            <a key={href} href={href} className="text-muted-foreground transition-colors hover:text-foreground">
              {label}
            </a>
          ))}
        </div>
        <ThemeToggle />
      </div>
    </footer>
  );
}
