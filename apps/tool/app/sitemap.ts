import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";
import { tools } from "@/lib/tools";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    // 公開済み(ready)のツールだけを載せる。準備中のページはまだ存在しない。
    ...tools
      .filter((t) => t.ready)
      .map((t) => ({ url: `${siteUrl}/${t.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
