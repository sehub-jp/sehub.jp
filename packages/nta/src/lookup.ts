// 国税庁 Web-API の呼び出し。サーバー側(Route Handler / Server Action)だけで使う。
// アプリケーションID は NTA_APP_ID から読む。NEXT_PUBLIC_ を付けない。ID を URL ごとログに出さないこと。
import { isValidCorporateNumber, isValidInvoiceNumberFormat, normalizeNumber } from "./number.ts";
import {
  parseCorporationCsv,
  parseCorporationHistoryCsv,
  parseCorporationListCsv,
  parseInvoiceHistoryJson,
  parseInvoiceJson,
  parseInvoiceListJson,
  type Corporation,
  type CorporationHistory,
  type CorporationList,
  type InvoiceHistory,
  type InvoiceIssuer,
} from "./parse.ts";

export type {
  Corporation,
  CorporationHistory,
  CorporationHistoryEntry,
  CorporationList,
  InvoiceHistory,
  InvoiceHistoryEntry,
  InvoiceIssuer,
} from "./parse.ts";

export type LookupResult<T> =
  | { status: "found"; data: T }
  | { status: "not_found" }
  | { status: "invalid_format" }
  /** 通信・設定・API 側の問題。登録の可否には使わず、後で再確認する。 */
  | { status: "error"; reason: "no_app_id" | "too_many" | "rate_limited" | "unauthorized" | "unavailable" | "bad_response" };

const CORPORATION_API = "https://api.houjin-bangou.nta.go.jp/4/num";
const INVOICE_API = "https://web-api.invoice-kohyo.nta.go.jp/1/num";
const TIMEOUT_MS = 8000;

type Options = { appId?: string; fetch?: typeof fetch };

function errorFromStatus(status: number): LookupResult<never> {
  if (status === 403) return { status: "error", reason: "rate_limited" };
  if (status === 404) return { status: "error", reason: "unauthorized" }; // ID 未登録・無効
  return { status: "error", reason: "unavailable" };
}

async function get(url: string, opts: Options): Promise<Response | null> {
  try {
    return await (opts.fetch ?? fetch)(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    return null;
  }
}

/** 法人番号から法人の基本3情報を取得する。 */
export async function lookupCorporation(
  corporateNumber: string,
  opts: Options = {},
): Promise<LookupResult<Corporation>> {
  const number = normalizeNumber(corporateNumber);
  if (!isValidCorporateNumber(number)) return { status: "invalid_format" };
  const id = opts.appId ?? process.env.NTA_APP_ID;
  if (!id) return { status: "error", reason: "no_app_id" };

  const res = await get(`${CORPORATION_API}?id=${encodeURIComponent(id)}&number=${number}&type=02&history=0`, opts);
  if (!res) return { status: "error", reason: "unavailable" };
  if (!res.ok) return errorFromStatus(res.status);
  const corp = parseCorporationCsv(await res.text());
  if (!corp) return { status: "not_found" };
  if (corp.corporateNumber !== number) return { status: "error", reason: "bad_response" };
  return { status: "found", data: corp };
}

/** 法人番号から、名称・所在地などの変更履歴を新しい順に取得する。 */
export async function lookupCorporationHistory(
  corporateNumber: string,
  opts: Options = {},
): Promise<LookupResult<CorporationHistory>> {
  const number = normalizeNumber(corporateNumber);
  if (!isValidCorporateNumber(number)) return { status: "invalid_format" };
  const id = opts.appId ?? process.env.NTA_APP_ID;
  if (!id) return { status: "error", reason: "no_app_id" };

  const res = await get(`${CORPORATION_API}?id=${encodeURIComponent(id)}&number=${number}&type=02&history=1`, opts);
  if (!res) return { status: "error", reason: "unavailable" };
  if (!res.ok) return errorFromStatus(res.status);
  const history = parseCorporationHistoryCsv(await res.text());
  return history.entries.length === 0 ? { status: "not_found" } : { status: "found", data: history };
}

/** インボイス登録番号(T+13桁)から適格請求書発行事業者の公表情報を取得する。未登録は not_found。 */
export async function lookupInvoiceIssuer(
  invoiceNumber: string,
  opts: Options = {},
): Promise<LookupResult<InvoiceIssuer>> {
  const number = normalizeNumber(invoiceNumber);
  if (!isValidInvoiceNumberFormat(number)) return { status: "invalid_format" };
  const id = opts.appId ?? process.env.NTA_APP_ID;
  if (!id) return { status: "error", reason: "no_app_id" };

  const res = await get(`${INVOICE_API}?id=${encodeURIComponent(id)}&number=${number}&type=21&history=0`, opts);
  if (!res) return { status: "error", reason: "unavailable" };
  if (!res.ok) return errorFromStatus(res.status);
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { status: "error", reason: "bad_response" };
  }
  const issuer = parseInvoiceJson(body);
  if (!issuer) return { status: "not_found" };
  if (issuer.registrationNumber !== number) return { status: "error", reason: "bad_response" };
  return { status: "found", data: issuer };
}

/** インボイス登録番号から、登録・変更・失効などの履歴を新しい順に取得する。未登録は not_found。 */
export async function lookupInvoiceHistory(
  invoiceNumber: string,
  opts: Options = {},
): Promise<LookupResult<InvoiceHistory>> {
  const number = normalizeNumber(invoiceNumber);
  if (!isValidInvoiceNumberFormat(number)) return { status: "invalid_format" };
  const id = opts.appId ?? process.env.NTA_APP_ID;
  if (!id) return { status: "error", reason: "no_app_id" };

  const res = await get(`${INVOICE_API}?id=${encodeURIComponent(id)}&number=${number}&type=21&history=1`, opts);
  if (!res) return { status: "error", reason: "unavailable" };
  if (!res.ok) return errorFromStatus(res.status);
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { status: "error", reason: "bad_response" };
  }
  const history = parseInvoiceHistoryJson(body);
  return history.entries.length === 0 ? { status: "not_found" } : { status: "found", data: history };
}

/**
 * 法人名で検索する(部分一致・あいまい検索)。最大 2,000 件ずつ返り、`divide` で次を取る。
 * 該当が多すぎると API が拒否する(too_many)ので、条件を足してもらう。
 */
export async function searchCorporationsByName(
  name: string,
  opts: Options & { divide?: number; excludeClosed?: boolean } = {},
): Promise<LookupResult<CorporationList>> {
  // 検索対象が「JIS 第一・第二水準」(target=1)のとき、英数字・記号は全角で送る必要がある(概要編 4.1.3)。
  const q = name
    .normalize("NFKC")
    .trim()
    .replace(/[\u0021-\u007e]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0))
    .replace(/\s+/g, "");
  if (q === "" || q.length > 150) return { status: "invalid_format" };
  const id = opts.appId ?? process.env.NTA_APP_ID;
  if (!id) return { status: "error", reason: "no_app_id" };

  const params = new URLSearchParams({
    id,
    name: q,
    type: "02",
    mode: "2",
    target: "1",
    divide: String(opts.divide ?? 1),
  });
  // close=0: 登記記録の閉鎖等があった法人を応答しない(既定は含める)。
  if (opts.excludeClosed) params.set("close", "0");
  const res = await get(`https://api.houjin-bangou.nta.go.jp/4/name?${params}`, opts);
  if (!res) return { status: "error", reason: "unavailable" };
  if (res.status === 400) {
    // エラーは CSV で「エラーコード,メッセージ」の形で返る。180 は件数が多すぎる。
    const text = await res.text();
    const code = Number(text.trimStart().split(",")[0]);
    if (code === 180) return { status: "error", reason: "too_many" };
    // 100〜103: 名称が空、UTF-8 でない、「株式会社」など組織名称だけ、など。入力の問題。
    if (code >= 100 && code <= 103) return { status: "invalid_format" };
    return { status: "error", reason: "bad_response" };
  }
  if (!res.ok) return errorFromStatus(res.status);
  const list = parseCorporationListCsv(await res.text());
  return list.items.length === 0 ? { status: "not_found" } : { status: "found", data: list };
}

/**
 * インボイス登録番号を最大 10 件ずつまとめて調べる。登録のない番号は結果に含まれない。
 * 1 件でも通信エラーなら全体をエラーにする(一部だけ「未登録」に見えるのを避ける)。
 */
export async function lookupInvoiceIssuers(
  invoiceNumbers: string[],
  opts: Options = {},
): Promise<LookupResult<InvoiceIssuer[]>> {
  const numbers = [...new Set(invoiceNumbers.map(normalizeNumber))];
  if (numbers.length === 0) return { status: "found", data: [] };
  if (!numbers.every(isValidInvoiceNumberFormat)) return { status: "invalid_format" };
  const id = opts.appId ?? process.env.NTA_APP_ID;
  if (!id) return { status: "error", reason: "no_app_id" };

  const chunks: string[][] = [];
  for (let i = 0; i < numbers.length; i += 10) chunks.push(numbers.slice(i, i + 10));

  const results = await Promise.all(
    chunks.map(async (chunk): Promise<LookupResult<InvoiceIssuer[]>> => {
      const url = `${INVOICE_API}?id=${encodeURIComponent(id)}&number=${chunk.join(",")}&type=21&history=0`;
      const res = await get(url, opts);
      if (!res) return { status: "error", reason: "unavailable" };
      if (!res.ok) return errorFromStatus(res.status);
      try {
        return { status: "found", data: parseInvoiceListJson(await res.json()) };
      } catch {
        return { status: "error", reason: "bad_response" };
      }
    }),
  );
  const failed = results.find((r) => r.status === "error");
  if (failed) return failed;
  return { status: "found", data: results.flatMap((r) => (r.status === "found" ? r.data : [])) };
}
