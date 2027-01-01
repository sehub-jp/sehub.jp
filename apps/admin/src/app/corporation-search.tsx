"use client";

import { useState, useTransition } from "react";
import { searchCorporations, type CorporationHit, type CorporationSearchState } from "./corporation-actions";

const invoiceLabel: Record<CorporationHit["invoice"], string> = {
  registered: "インボイス登録あり",
  inactive: "インボイス登録は失効・取消",
  none: "インボイス登録なし",
  unknown: "インボイス登録は確認できず",
};

/**
 * 国税庁のデータから法人を探して、フォームに入れる。入力の手助けで、必須ではない(手で入力して進められる)。
 * 国税庁のデータは「その法人があること」を示すだけで、「あなたがその法人の人であること」は示さない。
 * フォームの外側の入力なので、name を付けない(送信されない)。Enter でフォームを送信しないようにする。
 */
export function CorporationSearch({ onPick, label = "国税庁のデータから探す(任意)" }: { onPick: (hit: CorporationHit) => void; label?: string }) {
  const [query, setQuery] = useState("");
  const [state, setState] = useState<CorporationSearchState | null>(null);
  // ページ送りは、入力欄を書き換えても、検索した語のまま行う。
  const [searched, setSearched] = useState("");
  const [pending, start] = useTransition();

  const run = (q: string, page: number) =>
    start(async () => {
      setSearched(q);
      setState(await searchCorporations(q, page));
    });

  return (
    <section aria-label="国税庁のデータから探す" className="flex flex-col gap-2 border border-border p-3">
      <h2 className="text-sm font-medium">{label}</h2>
      <p className="text-xs text-muted-foreground">法人名か法人番号で探し、選ぶと下の欄に入ります。</p>
      <div className="flex gap-2">
        <input
          type="search"
          aria-label="法人名または法人番号"
          value={query}
          maxLength={150}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (!pending) run(query, 1);
            }
          }}
          className="h-8 min-w-0 flex-1 border border-(--ui-input) bg-background px-2 text-sm"
        />
        <button type="button" onClick={() => run(query, 1)} disabled={pending} className="h-8 border border-border px-3 text-sm disabled:opacity-50">
          {pending ? "検索中…" : "探す"}
        </button>
      </div>

      <div role="status" aria-live="polite">
        {state?.message && <p className="text-xs text-muted-foreground">{state.message}</p>}
        {state?.hits && (
          <>
            <p className="mb-1 text-xs text-muted-foreground">
              {state.total} 件のうち {state.from}〜{state.to} 件目
              {state.capped ? "(国税庁の応答は先頭の 2,000 件まで。法人名を足すと絞れます)" : ""}
            </p>
            <ul className="flex flex-col divide-y divide-border">
              {state.hits.map((hit) => (
                <li key={hit.corporateNumber}>
                  <button
                    type="button"
                    onClick={() => onPick(hit)}
                    className="flex w-full flex-col gap-0.5 py-2 text-left text-sm hover:bg-muted"
                  >
                    <span className="font-medium">{hit.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {hit.corporateNumber} ・ {hit.address}
                    </span>
                    <span className="text-xs text-muted-foreground">{invoiceLabel[hit.invoice]}</span>
                  </button>
                </li>
              ))}
            </ul>
            {state.pageCount > 1 && (
              <nav aria-label="ページ送り" className="mt-2 flex items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  disabled={pending || state.page <= 1}
                  onClick={() => run(searched, state.page - 1)}
                  className="border border-border px-2 py-1 enabled:hover:bg-muted disabled:opacity-40"
                >
                  前へ
                </button>
                <span className="text-muted-foreground">
                  {state.page} / {state.pageCount} ページ
                </span>
                <button
                  type="button"
                  disabled={pending || state.page >= state.pageCount}
                  onClick={() => run(searched, state.page + 1)}
                  className="border border-border px-2 py-1 enabled:hover:bg-muted disabled:opacity-40"
                >
                  次へ
                </button>
              </nav>
            )}
          </>
        )}
      </div>
    </section>
  );
}
