import { GoogleTagManager } from "@next/third-parties/google";

/** www の GTM コンテナ(既定値)。tool と doc は gtmId で専用コンテナを渡す。公開 ID なのでコードに置いてよい。 */
const DEFAULT_GTM_ID = "GTM-P6FMPMTM";

/**
 * Google Tag Manager を読み込む。本番ビルドのみ有効で、開発中はデータを汚さない。
 * サイトごとに別コンテナを使うときは `gtmId` を渡す。
 * `NEXT_PUBLIC_GTM_ID` で上書きでき、空文字にすると無効化できる。
 */
export function Analytics({ gtmId = DEFAULT_GTM_ID }: { gtmId?: string }) {
  if (process.env.NODE_ENV !== "production") return null;
  const id = process.env.NEXT_PUBLIC_GTM_ID ?? gtmId;
  if (!id) return null;
  return <GoogleTagManager gtmId={id} />;
}
