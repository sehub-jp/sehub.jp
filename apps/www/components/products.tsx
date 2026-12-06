import { site } from "./site";

const products = [
  {
    name: "Docs",
    host: "doc.sehub.jp",
    href: site.docUrl,
    title: "ドキュメント",
    body: "ガイドとリファレンスを一か所に。全文検索とダークモードに対応しています。",
  },
  {
    name: "Tools",
    host: "tool.sehub.jp",
    href: site.toolUrl,
    title: "ツール",
    body: "ブラウザだけで動く小さなツール集。インストール不要で、すぐに使えます。",
  },
];

export function Products() {
  return (
    <section id="products" className="mx-auto max-w-5xl scroll-mt-14 px-6 py-16">
      <h2 className="text-sm font-medium text-muted-foreground">プロダクト</h2>
      <div className="mt-6 grid gap-px border border-border bg-border sm:grid-cols-2">
        {products.map((p) => (
          <a
            key={p.name}
            href={p.href}
            className="group flex flex-col gap-3 bg-background p-8 transition-colors hover:bg-muted"
          >
            <span className="font-mono text-xs text-muted-foreground">{p.host}</span>
            <h3 className="text-2xl font-semibold tracking-tight">{p.title}</h3>
            <p className="text-muted-foreground">{p.body}</p>
            <span className="mt-4 text-sm font-medium">
              開く <span className="inline-block transition-transform group-hover:translate-x-1">→</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
