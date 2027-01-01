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
  const [pending, start] = useTransition();

  const run = () => start(async () => setState(await searchCorporations(query)));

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
              if (!pending) run();
            }
          }}
          className="h-8 min-w-0 flex-1 border border-(--ui-input) bg-background px-2 text-sm"
        />
        <button type="button" onClick={run} disabled={pending} className="h-8 border border-border px-3 text-sm disabled:opacity-50">
          {pending ? "検索中…" : "探す"}
        </button>
      </div>

      <div role="status" aria-live="polite">
        {state?.message && <p className="text-xs text-muted-foreground">{state.message}</p>}
        {state?.hits && (
          <>
            {state.total > state.hits.length && (
              <p className="mb-1 text-xs text-muted-foreground">
                {state.total} 件のうち、先頭の {state.hits.length} 件です。法人名を足すと絞れます。
              </p>
            )}
            <ul className="flex flex-col divide-y divide-border">
              {state.hits.map((hit) => (
                <li key={hit.corporateNumber}>
                  <button
                    type="button"
                    disabled={hit.closed}
                    onClick={() => onPick(hit)}
                    className="flex w-full flex-col gap-0.5 py-2 text-left text-sm enabled:hover:bg-muted disabled:opacity-50"
                  >
                    <span className="font-medium">{hit.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {hit.corporateNumber} ・ {hit.address}
                    </span>
                    <span className="text-xs text-muted-foreground">{hit.closed ? "登記記録は閉鎖されています" : invoiceLabel[hit.invoice]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
