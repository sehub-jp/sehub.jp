import { cacheLife } from "next/cache";
import { secondsUntilNextRefresh } from "@sehub/nta/schedule";
import {
  lookupCorporationHistory,
  lookupInvoiceHistory,
  type CorporationHistoryEntry,
  type InvoiceHistoryEntry,
} from "@sehub/nta/lookup";
import { searchCompanies, type CompanySearch } from "@sehub/nta/search";

export type CompanySearchResult =
  | { status: "found"; data: CompanySearch }
  | { status: "not_found" }
  | { status: "invalid_format" }
  | { status: "error"; reason: string };

/**
 * 企業検索(国税庁 Web-API)。結果は「次に国税庁が更新する時刻」までキャッシュする
 * (法人番号は平日の 11 時と 16 時ごろに更新される)。同じ ID で短時間に大量にアクセスすると、
 * 国税庁に ID を止められるので、問い合わせはできるだけ減らす。
 * 失敗はすぐ再試行できるよう、ほぼキャッシュしない。
 */
export async function searchCompaniesCached(query: string): Promise<CompanySearchResult> {
  "use cache";
  const result = await searchCompanies(query);
  if (result.status === "error") {
    cacheLife({ stale: 0, revalidate: 5, expire: 60 });
  } else {
    const untilRefresh = secondsUntilNextRefresh();
    // expire は revalidate より長くする。更新後も、次のアクセスまでは古い結果を出して裏で取り直す。
    cacheLife({ stale: 300, revalidate: untilRefresh, expire: untilRefresh + 24 * 3600 });
  }
  return result;
}

export type CompanyHistoryResult =
  | { status: "found"; entries: CorporationHistoryEntry[]; lastUpdate: string | null }
  | { status: "unavailable" };

/** 法人の変更履歴。キャッシュの考え方は検索と同じ。取得できなくても詳細ページ自体は出せるよう、理由は持たない。 */
export async function companyHistoryCached(corporateNumber: string): Promise<CompanyHistoryResult> {
  "use cache";
  const result = await lookupCorporationHistory(corporateNumber);
  if (result.status !== "found") {
    cacheLife({ stale: 0, revalidate: 5, expire: 60 });
    return { status: "unavailable" };
  }
  const untilRefresh = secondsUntilNextRefresh();
  cacheLife({ stale: 300, revalidate: untilRefresh, expire: untilRefresh + 24 * 3600 });
  return { status: "found", entries: result.data.entries, lastUpdate: result.data.lastUpdate };
}

export type InvoiceHistoryResult =
  | { status: "found"; entries: InvoiceHistoryEntry[]; lastUpdate: string | null }
  | { status: "unavailable" };

/** インボイス登録の履歴(T 番号)。キャッシュの考え方は法人の履歴と同じ。 */
export async function invoiceHistoryCached(invoiceNumber: string): Promise<InvoiceHistoryResult> {
  "use cache";
  const result = await lookupInvoiceHistory(invoiceNumber);
  if (result.status !== "found") {
    cacheLife({ stale: 0, revalidate: 5, expire: 60 });
    return { status: "unavailable" };
  }
  const untilRefresh = secondsUntilNextRefresh();
  cacheLife({ stale: 300, revalidate: untilRefresh, expire: untilRefresh + 24 * 3600 });
  return { status: "found", entries: result.data.entries, lastUpdate: result.data.lastUpdate };
}
