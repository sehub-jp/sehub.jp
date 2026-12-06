export type Category = "text" | "dev" | "convert";

export const categories: { id: Category; label: string }[] = [
  { id: "text", label: "テキスト" },
  { id: "dev", label: "開発" },
  { id: "convert", label: "変換" },
];

export type Tool = {
  slug: string;
  name: string;
  description: string;
  category: Category;
  /** false = not built yet; shown as "準備中" and not linked. */
  ready: boolean;
};

export const tools: Tool[] = [
  { slug: "json", name: "JSON フォーマッタ", description: "JSON の整形・圧縮・検証。", category: "dev", ready: false },
  { slug: "base64", name: "Base64 変換", description: "テキストと Base64 を相互に変換します。", category: "convert", ready: false },
  { slug: "url", name: "URL エンコード", description: "URL のエンコードとデコード。", category: "convert", ready: false },
  { slug: "uuid", name: "UUID 生成", description: "UUID v4 / v7 をまとめて生成します。", category: "dev", ready: false },
  { slug: "timestamp", name: "タイムスタンプ変換", description: "UNIX 時間と日時を相互に変換します。", category: "dev", ready: false },
  { slug: "hash", name: "ハッシュ計算", description: "SHA-256 などのハッシュ値を計算します。", category: "dev", ready: false },
  { slug: "diff", name: "テキスト差分", description: "2 つのテキストの違いを比較します。", category: "text", ready: false },
  { slug: "counter", name: "文字数カウント", description: "文字数・行数・バイト数を数えます。", category: "text", ready: false },
];
