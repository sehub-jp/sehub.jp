const features = [
  { title: "高速", body: "静的生成と最小限の JavaScript で、素早く表示します。" },
  { title: "アクセシブル", body: "キーボード操作とスクリーンリーダーを考慮した UI を採用しています。" },
  { title: "ダークモード", body: "システム設定に合わせて自動で切り替わり、フッターから手動でも選べます。" },
];

export function Features() {
  return (
    <section id="features" className="mx-auto max-w-5xl scroll-mt-14 px-6 py-16">
      <h2 className="text-sm font-medium text-muted-foreground">特長</h2>
      <div className="mt-6 grid gap-10 sm:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="border-t border-foreground pt-4">
            <h3 className="font-semibold">{f.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
