'use client';

import { MonitorIcon, MoonIcon, SunIcon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';

const themes = [
  { value: 'system', label: 'System', icon: MonitorIcon },
  { value: 'light', label: 'Light', icon: SunIcon },
  { value: 'dark', label: 'Dark', icon: MoonIcon },
] as const;

const noSubscribe = () => () => {};

/** www / tool のフッターと同じ見た目のテーマ切り替え(Fumadocs の next-themes を使用)。 */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);

  return (
    <div role="group" aria-label="Theme" className="flex w-fit items-center gap-1">
      {themes.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          aria-label={label}
          aria-pressed={hydrated && theme === value}
          onClick={() => setTheme(value)}
          className="inline-flex size-8 items-center justify-center border border-transparent text-fd-muted-foreground transition-colors hover:text-fd-foreground aria-pressed:border-fd-foreground aria-pressed:text-fd-foreground [&_svg]:size-4"
        >
          <Icon />
        </button>
      ))}
    </div>
  );
}
