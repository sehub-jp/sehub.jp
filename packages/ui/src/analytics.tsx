import { GoogleTagManager } from "@next/third-parties/google";

/** Sehub 共通の GTM コンテナ(3 サイトで同じ ID を使う)。公開 ID なのでコードに置いてよい。 */
const DEFAULT_GTM_ID = "GTM-P6FMPMTM";

/**
 * Google Tag Manager を読み込む。本番ビルドのみ有効で、開発中はデータを汚さない。
 * `NEXT_PUBLIC_GTM_ID` で上書きでき、空文字にすると無効化できる。
 */
export function Analytics() {
  if (process.env.NODE_ENV !== "production") return null;
  const id = process.env.NEXT_PUBLIC_GTM_ID ?? DEFAULT_GTM_ID;
  if (!id) return null;
  return <GoogleTagManager gtmId={id} />;
}
