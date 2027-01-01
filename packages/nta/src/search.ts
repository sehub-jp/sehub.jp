// 企業検索: 法人番号 API の結果に「適格請求書発行事業者か」を付ける。
import {
  invoiceNumberOfCorporation,
  isValidCorporateNumber,
  isValidInvoiceNumberFormat,
  normalizeNumber,
} from "./number.ts";
import { isInvoiceActive, type Corporation, type InvoiceIssuer } from "./parse.ts";
import {
  lookupCorporation,
  lookupInvoiceIssuer,
  lookupInvoiceIssuers,
  searchCorporationsByName,
  type LookupResult,
} from "./lookup.ts";

export type InvoiceFlag =
  /** 適格請求書発行事業者として登録されている(現在有効) */
  | { status: "registered"; number: string; registrationDate: string }
  /** 登録の記録はあるが、取消・失効・登録前で現在は有効でない */
  | { status: "inactive"; number: string; registrationDate: string; expireDate: string | null; disposalDate: string | null }
  /** 登録されていない */
  | { status: "none" }
  /** 確認できなかった(通信エラーなど)。「登録なし」とは区別する */
  | { status: "unknown" };

export type { CorporationHistoryEntry, InvoiceHistoryEntry, InvoiceIssuer } from "./parse.ts";

export type CompanyHit = { corporation: Corporation; invoice: InvoiceFlag };

export type CompanySearch =
  | {
      query: string;
      /** "number" 法人番号(または法人の T 番号)での検索 / "name" 名称での検索 */
      by: "number" | "name";
      /** 該当した総件数。items はそのうち、要求した範囲(offset から limit 件)。 */
      total: number;
      /** 国税庁の 1 回の応答に入っていた件数(ページ送りできる範囲)。total が 2,000 を超えると total より小さくなる。 */
      available?: number;
      items: CompanyHit[];
    }
  | {
      query: string;
      /** 個人事業主などの T 番号。法人番号の情報はなく、インボイスの公表情報だけ。 */
      by: "invoice";
      issuer: InvoiceIssuer;
      /** 現在も登録が有効か */
      active: boolean;
    };

type Options = {
  appId?: string;
  fetch?: typeof fetch;
  /** 1 回に返す件数(名称検索)。 */
  limit?: number;
  /** 名称検索で、先頭から読み飛ばす件数(ページ送り用)。 */
  offset?: number;
  /** 登記記録が閉鎖された法人を結果に入れない。 */
  excludeClosed?: boolean;
  today?: string;
};

/** 日本時間の今日(YYYY-MM-DD)。 */
export function todayInJapan(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(now);
}

function flagFor(
  corp: Corporation,
  issuers: Map<string, InvoiceIssuer> | null,
  today: string,
): InvoiceFlag {
  if (!issuers) return { status: "unknown" };
  // 法人のインボイス番号は T + 法人番号
  const number = invoiceNumberOfCorporation(corp.corporateNumber);
  const issuer = issuers.get(number);
  if (!issuer) return { status: "none" };
  return isInvoiceActive(issuer, today)
    ? { status: "registered", number, registrationDate: issuer.registrationDate }
    : {
        status: "inactive",
        number,
        registrationDate: issuer.registrationDate,
        expireDate: issuer.expireDate,
        disposalDate: issuer.disposalDate,
      };
}

/**
 * 検索語の種類ごとに調べる。
 *  - 13桁の数字: 法人番号
 *  - T + 13桁: インボイス登録番号。法人の番号(T + 法人番号)なら法人番号の検索と同じ結果にする。
 *    法人番号として存在しない T 番号(個人事業主など)は、インボイスの公表情報だけを返す。
 *  - それ以外: 法人名
 * 登記記録が閉鎖された法人は、インボイスの照会を省く(登録があっても意味がないため)。
 */
export async function searchCompanies(
  query: string,
  opts: Options = {},
): Promise<LookupResult<CompanySearch>> {
  const q = query.normalize("NFKC").trim();
  const limit = opts.limit ?? 30;
  const today = opts.today ?? todayInJapan();
  const asNumber = normalizeNumber(q);

  let by: "number" | "name";
  let total: number;
  let corporations: Corporation[];

  const isCorporateNumber = /^\d{13}$/.test(asNumber);
  const isInvoiceNumber = isValidInvoiceNumberFormat(asNumber);

  if (isCorporateNumber || isInvoiceNumber) {
    const digits = isInvoiceNumber ? asNumber.slice(1) : asNumber;
    // 13桁の数字は番号として扱う。検査用数字が合わなければ、探す前に分かる。
    if (isCorporateNumber && !isValidCorporateNumber(digits)) return { status: "invalid_format" };

    if (isValidCorporateNumber(digits)) {
      const r = await lookupCorporation(digits, opts);
      // 閉鎖された法人を除く指定のときは、見つからなかったものとして扱う。
      if (r.status === "found" && opts.excludeClosed && r.data.closeDate) return { status: "not_found" };
      if (r.status === "found") {
        by = "number";
        total = 1;
        corporations = [r.data];
        return withInvoiceFlags(q, by, total, corporations, opts, today);
      }
      // 法人番号として存在しない T 番号は、個人事業主の番号かもしれない(検査用数字がたまたま合うことがある)
      if (r.status !== "not_found" || !isInvoiceNumber) return r;
    }

    const inv = await lookupInvoiceIssuer(asNumber, opts);
    if (inv.status !== "found") return inv;
    return {
      status: "found",
      data: { query: q, by: "invoice", issuer: inv.data, active: isInvoiceActive(inv.data, today) },
    };
  }

  const r = await searchCorporationsByName(q, opts);
  if (r.status !== "found") return r;
  by = "name";
  total = r.data.total;
  // 念のため、API が閉鎖法人を返してきても除く(close=0 を付けていても)。
  const all = opts.excludeClosed ? r.data.items.filter((c) => !c.closeDate) : r.data.items;
  const offset = Math.max(0, opts.offset ?? 0);
  corporations = all.slice(offset, offset + limit);
  const result = await withInvoiceFlags(q, by, total, corporations, opts, today);
  if (result.status === "found" && result.data.by !== "invoice") result.data.available = all.length;
  return result;
}

async function withInvoiceFlags(
  query: string,
  by: "number" | "name",
  total: number,
  corporations: Corporation[],
  opts: Options,
  today: string,
): Promise<LookupResult<CompanySearch>> {
  const targets = corporations.filter((c) => !c.closeDate);
  const inv = await lookupInvoiceIssuers(
    targets.map((c) => invoiceNumberOfCorporation(c.corporateNumber)),
    opts,
  );
  const issuers =
    inv.status === "found" ? new Map(inv.data.map((i) => [i.registrationNumber, i])) : null;

  return {
    status: "found",
    data: {
      query,
      by,
      total,
      items: corporations.map((corporation) => ({
        corporation,
        invoice: corporation.closeDate ? { status: "none" } : flagFor(corporation, issuers, today),
      })),
    },
  };
}

const KIND_LABELS: Record<string, string> = {
  "101": "国の機関",
  "201": "地方公共団体",
  "301": "株式会社",
  "302": "有限会社",
  "303": "合名会社",
  "304": "合資会社",
  "305": "合同会社",
  "399": "その他の設立登記法人",
  "401": "外国会社等",
  "499": "その他",
};

/** 法人種別コードの表示名。 */
export function corporationKindLabel(kind: string): string {
  return KIND_LABELS[kind] ?? "その他";
}

const PROCESS_LABELS: Record<string, string> = {
  "01": "新規指定",
  "11": "商号又は名称の変更",
  "12": "国内所在地の変更",
  "13": "国外所在地の変更",
  "21": "登記記録の閉鎖等",
  "22": "登記記録の復活等",
  "71": "吸収合併",
  "72": "吸収合併の無効",
  "81": "商号の登記の抹消",
};

/** 履歴の処理区分コードの表示名。 */
export function corporationProcessLabel(process: string): string {
  return PROCESS_LABELS[process] ?? "変更";
}

const INVOICE_PROCESS_LABELS: Record<string, string> = {
  "01": "登録",
  "02": "公表内容の変更",
  "03": "登録の失効",
  "04": "登録の取消",
};

/** インボイス履歴の処理区分コードの表示名。 */
export function invoiceProcessLabel(process: string): string {
  return INVOICE_PROCESS_LABELS[process] ?? "変更";
}

const CLOSE_CAUSE_LABELS: Record<string, string> = {
  "01": "清算の結了等",
  "11": "合併による解散等",
  "21": "登記官による閉鎖",
  "31": "その他の清算の結了等",
};

/** 登記記録の閉鎖等の事由コードの表示名。未知のコードは null。 */
export function closeCauseLabel(code: string | null): string | null {
  return code ? (CLOSE_CAUSE_LABELS[code] ?? null) : null;
}
