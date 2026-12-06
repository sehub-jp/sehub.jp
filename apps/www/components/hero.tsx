import { Button } from "@sehub/ui/button";
import { site } from "./site";

export function Hero() {
  return (
    <section className="mx-auto max-w-5xl px-6 pt-24 pb-20 sm:pt-32">
      <p className="mb-5 inline-block border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground">
        sehub.jp
      </p>
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-6xl sm:leading-[1.1]">
        ドキュメントとツールを、
        <br />
        ひとつのハブに。
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground text-pretty">
        Sehub は、読むためのドキュメントと、すぐ使えるツールを集めたサイトです。
        シンプルで高速、どこからでもアクセスできます。
      </p>
      <div className="mt-10 flex flex-wrap gap-3">
        <Button data-variant="solid" render={<a href={site.docUrl} />}>
          ドキュメントを読む
        </Button>
        <Button render={<a href={site.toolUrl} />}>ツールを使う</Button>
      </div>
    </section>
  );
}
