import type { ReactNode } from "react";
import { ReportBugLink } from "./report-bug-link";

// Tailwind は完全なクラス名しか拾えないので、配色ごとに文字列をそのまま持つ。
const variants = {
  // ui-sdk のトークン(www / tool)。
  ui: {
    footer: "border-t border-border",
    inner: "text-muted-foreground",
    link: "text-muted-foreground hover:text-foreground",
    bug: undefined,
  },
  // Fumadocs のトークン(doc)。ui-sdk のスタイルを読み込まないので、ボタンの見た目も自前で指定する。
  fumadocs: {
    footer: "border-t border-fd-border",
    inner: "text-fd-muted-foreground",
    link: "text-fd-muted-foreground hover:text-fd-foreground",
    bug: "inline-flex h-8 items-center bg-fd-foreground px-3 text-fd-background transition-opacity hover:opacity-85",
  },
} as const;

/**
 * 3 つのサイト共通のフッター。
 * @param copyright 著作権表記に出す文字列(例: `sehub.jp`)。
 * @param mainUrl プライバシーポリシー・利用規約を置くメインサイトの URL。www は省略(相対リンク)。
 * @param themeToggle テーマ切り替え。サイトごとに実装が違うので呼び出し側から渡す。
 */
export function SiteFooter({
  copyright,
  mainUrl = "",
  themeToggle,
  variant = "ui",
  className = "mt-16",
}: {
  copyright: string;
  mainUrl?: string;
  themeToggle: ReactNode;
  variant?: keyof typeof variants;
  className?: string;
}) {
  const v = variants[variant];
  return (
    <footer className={`${className} ${v.footer}`}>
      <div
        className={`mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-8 text-sm ${v.inner}`}
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span>© {copyright}</span>
          <a href={`${mainUrl}/privacy`} className={v.link}>プライバシーポリシー</a>
          <a href={`${mainUrl}/terms`} className={v.link}>利用規約</a>
          <ReportBugLink className={v.bug} />
        </div>
        {themeToggle}
      </div>
    </footer>
  );
}
