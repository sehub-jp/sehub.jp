import type { MetadataRoute } from "next";

// ログイン後の画面なので、検索エンジンには載せない。
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
