"use server";

import { PAGE_SIZE, searchCorporationsCached } from "@/lib/corporation-search";
import { requireUser } from "@/lib/session";

export type CorporationHit = {
  corporateNumber: string;
  name: string;
  address: string;
  /** インボイスの登録。unknown は、確認できなかった。 */
  invoice: "registered" | "inactive" | "none" | "unknown";
  /** 登録が有効なときの、T + 法人番号。 */
  invoiceNumber: string | null;
};

export type CorporationSearchState =
  | { hits: CorporationHit[]; total: number; page: number; pageCount: number; from: number; to: number; capped: boolean; message?: undefined }
  | { hits?: undefined; total?: undefined; page?: undefined; pageCount?: undefined; from?: undefined; to?: undefined; capped?: undefined; message: string };

/**
 * 法人を、国税庁のデータから探す(法人名、法人番号、T + 法人番号)。入力の手助けで、登録の条件にはしない。
 * 国税庁の検索は、ログインしていない人には使わせない(ID を止められないように)。
 * 返すのは、画面に出す分だけ(国税庁の応答をそのまま返さない)。
 */
export async function searchCorporations(query: string, page = 1): Promise<CorporationSearchState> {
  await requireUser();
  const q = String(query ?? "").trim();
  if (!q) return { message: "法人名か法人番号を入力してください。" };
  if (q.length > 150) return { message: "検索語が長すぎます。" };

  const pageNo = Number.isInteger(page) && page >= 1 && page <= 200 ? page : 1;
  const result = await searchCorporationsCached(q, pageNo);
  switch (result.status) {
    case "invalid_format":
      return { message: "検索語を確かめてください。法人番号は 13 桁です(検査用数字が合っていません)。" };
    case "not_found":
      return { message: "該当する法人が見つかりませんでした。登記記録が閉鎖された法人は表示していません。新しく作られた法人は、載るまで数日かかることがあります。手で入力して続けられます。" };
    case "error":
      return {
        message:
          result.reason === "too_many"
            ? "該当が多すぎます。法人名をもう少し足してください。"
            : "国税庁の検索を使えませんでした。手で入力して続けられます。",
      };
    case "found": {
      const data = result.data;
      if (data.by === "invoice") {
        return { message: "その番号は、法人番号のある法人ではありません(個人事業主の登録番号など)。個人事業主は「個人事業主」を選んでください。" };
      }
      const available = data.available ?? data.items.length;
      // 国税庁の応答は 1 回で最大 2,000 件。それを超える分は、法人名を足して絞ってもらう。
      const pageCount = Math.max(1, Math.ceil(available / PAGE_SIZE));
      if (data.items.length === 0) return { message: "このページには該当がありません。" };
      return {
        total: data.total,
        capped: data.total > available,
        page: pageNo,
        pageCount,
        from: (pageNo - 1) * PAGE_SIZE + 1,
        to: (pageNo - 1) * PAGE_SIZE + data.items.length,
        hits: data.items.map(({ corporation: c, invoice }) => ({
          corporateNumber: c.corporateNumber,
          name: c.name,
          address: `${c.prefecture}${c.city}${c.street}`.trim() || c.outsideAddress || "",
          invoice: invoice.status,
          invoiceNumber: invoice.status === "registered" ? invoice.number : null,
        })),
      };
    }
  }
}
