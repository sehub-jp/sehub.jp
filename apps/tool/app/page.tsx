import { mainUrl } from "@sehub/auth/urls";
import { SiteFooter } from "@sehub/ui/site-footer";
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
      <SiteFooter
        className="mt-24"
        copyright="sehub.jp"
        mainUrl={mainUrl}
        themeToggle={<ThemeToggle />}
      />
    </>
  );
}
