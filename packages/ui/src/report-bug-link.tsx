"use client";

import type { ComponentProps } from "react";

const ISSUES_URL = "https://github.com/sehub-jp/sehub.jp/issues/new";

/**
 * GitHub Issues のバグ報告フォームへのリンク。クリック時に、今開いているページの URL と
 * ブラウザ情報をフォームへ自動入力する(JS が無効でも通常のリンクとして開ける)。
 */
export function ReportBugLink({ children = "バグを報告", onClick, ...props }: Omit<ComponentProps<"a">, "href">) {
  return (
    <a
      {...props}
      href={`${ISSUES_URL}?template=bug_report.yml`}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const params = new URLSearchParams({
          template: "bug_report.yml",
          url: window.location.href,
          env: navigator.userAgent,
        });
        event.preventDefault();
        window.open(`${ISSUES_URL}?${params}`, "_blank", "noopener,noreferrer");
      }}
    >
      {children}
    </a>
  );
}
