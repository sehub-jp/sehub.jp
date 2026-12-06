import { ReportBugLink } from "@sehub/ui/report-bug-link";
import { ThemeToggle } from "@sehub/ui/theme-toggle";
import { Header } from "@/components/header";
import { ToolBrowser } from "@/components/tool-browser";

export default function Home() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6">
        <section className="pt-20 pb-12">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            ブラウザだけで使える、
            <br />
            小さなツール集。
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted-foreground text-pretty">
            インストール不要。入力したデータはブラウザの中だけで処理され、サーバーには送信されません。
          </p>
        </section>
        <ToolBrowser />
      </main>
      <footer className="mt-24 border-t border-border">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-8 text-sm text-muted-foreground">
          <div className="flex items-center gap-5">
            <span>© Sehub</span>
            <ReportBugLink className="inline-flex h-8 items-center border border-foreground px-3 text-foreground transition-colors hover:bg-foreground/[0.06]" />
          </div>
          <ThemeToggle />
        </div>
      </footer>
    </>
  );
}
