import { cacheLife } from "next/cache";
import { secondsUntilNextRefresh } from "@sehub/nta/schedule";
import { searchCompanies, type CompanySearch } from "@sehub/nta/search";

export type CorporationSearchResult =
  | { status: "found"; data: CompanySearch }
  | { status: "not_found" }
  | { status: "invalid_format" }
  | { status: "error"; reason: string };

/**
 * 国税庁の検索(法人番号・インボイス)。結果は「次に国税庁が更新する時刻」までキャッシュする。
 * 同じ ID で短時間に大量にアクセスすると、国税庁に ID を止められるため。失敗はほとんどキャッシュしない。
 * (主サイトの `searchCompaniesCached` と同じ考え方。公開データなので、利用者をまたいで共有してよい。)
 */
export const PAGE_SIZE = 10;

export async function searchCorporationsCached(query: string, page: number): Promise<CorporationSearchResult> {
  "use cache";
  // 入力の手助けなので、登記記録が閉鎖された法人は出さない。ページ送りは offset で切る(名称検索の応答は 1 回で最大 2,000 件)。
  const result = await searchCompanies(query, { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, excludeClosed: true });
  if (result.status === "error") {
    cacheLife({ stale: 0, revalidate: 5, expire: 60 });
  } else {
    const untilRefresh = secondsUntilNextRefresh();
    cacheLife({ stale: 300, revalidate: untilRefresh, expire: untilRefresh + 24 * 3600 });
  }
  return result;
}
