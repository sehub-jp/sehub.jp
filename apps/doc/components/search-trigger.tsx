'use client';

import { SearchIcon } from 'lucide-react';
import { useSearchContext } from 'fumadocs-ui/contexts/search';
import { useSyncExternalStore } from 'react';

const noSubscribe = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/** ui-sdk 公式サイトと同じ見た目の検索ボタン(検索ダイアログ自体は Fumadocs のもの)。 */
export function SearchTrigger() {
  const { setOpenSearch, enabled } = useSearchContext();
  // サーバーでは ⌘ を出し、ハイドレーション後に実際の OS に合わせる。
  const mac = useSyncExternalStore(noSubscribe, isMac, () => true);
  if (!enabled) return null;

  return (
    <button
      type="button"
      onClick={() => setOpenSearch(true)}
      className="flex h-8 w-48 items-center gap-2.5 border border-fd-foreground px-3 text-sm text-fd-muted-foreground transition-colors hover:bg-fd-foreground/[0.06] hover:text-fd-foreground"
    >
      <SearchIcon aria-hidden className="size-4 shrink-0" />
      <span>Search</span>
      <span aria-hidden className="ms-auto flex items-center gap-1 font-mono text-xs">
        <kbd className="border border-fd-border px-1 font-[inherit]">{mac ? '⌘' : 'Ctrl'}</kbd>
        <kbd className="border border-fd-border px-1 font-[inherit]">K</kbd>
      </span>
    </button>
  );
}
