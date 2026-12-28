"use client";

import type { ColorSchemeValue } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/react/preferences";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { colorScheme } from "./preferences";

const themes = [
  { value: "system", label: "システム", icon: MonitorIcon },
  { value: "light", label: "ライト", icon: SunIcon },
  { value: "dark", label: "ダーク", icon: MoonIcon },
] as const;

const noSubscribe = () => () => {};

export function ThemeToggle() {
  const { value } = usePreference(colorScheme);
  // 保存された選択はハイドレーションの後でないと分からない。サーバーでは何も押されていない状態で描画する
  // (ページの色自体は `data-color-scheme` で最初から正しい)。
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);

  return (
    <ToggleGroup
      aria-label="テーマ"
      className="flex w-fit items-center gap-1"
      value={hydrated ? [value] : []}
      onValueChange={(next, details) => {
        // 押されているボタンは押したままにする(必ずどれか 1 つが選ばれている)。
        if (!next.length) return;
        colorScheme.set(next[next.length - 1] as ColorSchemeValue, {
          reason: "item-press",
          event: details.event,
        });
      }}
    >
      {themes.map(({ value, label, icon: Icon }) => (
        <Toggle
          key={value}
          value={value}
          aria-label={label}
          className="inline-flex size-8 items-center justify-center border border-transparent text-muted-foreground transition-colors select-none hover:text-foreground data-pressed:border-foreground data-pressed:text-foreground [&_svg]:size-4"
        >
          <Icon />
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
