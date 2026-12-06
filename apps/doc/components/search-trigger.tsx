'use client';

import { SearchIcon } from 'lucide-react';
import { useSearchContext } from 'fumadocs-ui/contexts/search';

/** ui-sdk 公式サイトと同じ見た目の検索ボタン(検索ダイアログ自体は Fumadocs のもの)。 */
export function SearchTrigger() {
  const { setOpenSearch, enabled } = useSearchContext();
  if (!enabled) return null;

  return (
    <button
      type="button"
      onClick={() => setOpenSearch(true)}
      className="flex h-8 w-48 items-center gap-2.5 border border-fd-foreground px-3 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-foreground/[0.06] hover:text-fd-foreground"
    >
      <SearchIcon aria-hidden className="size-4 shrink-0" />
      <span>Search</span>
    </button>
  );
}
