import Link from 'next/link';
import { ReportBugLink } from '@sehub/ui/report-bug-link';
import { ThemeToggle } from '@/components/theme-toggle';
import { source } from '@/lib/source';

export default function Home() {
  const pages = source.getPages();

  return (
    <>
    <div className="mx-auto w-full max-w-5xl flex-1 px-6">
      <section className="pt-20 pb-14 sm:pt-28">
        <p className="mb-5 inline-block border border-fd-border px-2.5 py-1 font-mono text-xs text-fd-muted-foreground">
          doc.sehub.jp
        </p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.1]">
          Sehub ドキュメント
        </h1>
        <p className="mt-5 max-w-xl text-lg text-fd-muted-foreground text-pretty">
          ガイドとリファレンスをまとめたドキュメントサイトです。右上の検索から、いつでも目的のページを探せます。
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/docs"
            className="inline-flex h-9 items-center bg-fd-foreground px-4 text-sm font-medium text-fd-background transition-opacity hover:opacity-85"
          >
            ドキュメントを読む
          </Link>
          <a
            href="https://tool.sehub.jp"
            className="inline-flex h-9 items-center border border-fd-border px-4 text-sm font-medium transition-colors hover:bg-fd-muted"
          >
            ツールを使う
          </a>
        </div>
      </section>

      <section className="pb-24">
        <h2 className="text-sm font-medium text-fd-muted-foreground">ページ</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pages.map((page) => (
            <li key={page.url} className="border border-fd-border">
              <Link href={page.url} className="block h-full p-6 transition-colors hover:bg-fd-muted">
                <h3 className="font-semibold">{page.data.title}</h3>
                {page.data.description && (
                  <p className="mt-1 text-sm text-fd-muted-foreground">{page.data.description}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
    <footer className="mt-16 border-t border-fd-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-8 text-sm text-fd-muted-foreground">
        <div className="flex items-center gap-5">
          <span>© Sehub</span>
          <ReportBugLink className="inline-flex h-8 items-center border border-fd-foreground px-3 text-fd-foreground transition-colors hover:bg-fd-foreground/[0.06]" />
        </div>
        <ThemeToggle />
      </div>
    </footer>
    </>
  );
}
