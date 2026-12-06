"use client";

import type { ColorSchemeValue } from "@ui-sdk/core";
import { usePreference } from "@ui-sdk/react/preferences";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { colorScheme } from "./preferences";

const themes = [
  { value: "system", label: "System", icon: MonitorIcon },
  { value: "light", label: "Light", icon: SunIcon },
  { value: "dark", label: "Dark", icon: MoonIcon },
] as const;

const noSubscribe = () => () => {};

export function ThemeToggle() {
  const { value } = usePreference(colorScheme);
  // The saved choice is only known after hydration, so the server renders none
  // pressed; the page's colors are already right from `data-color-scheme`.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);

  return (
    <ToggleGroup
      aria-label="Theme"
      className="flex w-fit items-center gap-1"
      value={hydrated ? [value] : []}
      onValueChange={(next, details) => {
        // A pressed toggle stays pressed: there's always a theme.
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
