"use client";

import { Preferences } from "@ui-sdk/react/preferences";
import type { ReactNode } from "react";
import { colorScheme } from "./preferences";

const preferences = [colorScheme];

/** ルートレイアウトで 1 回だけ包む。保存されたテーマを最初の描画から反映する。 */
export function SitePreferences({ children }: { children: ReactNode }) {
  return <Preferences preferences={preferences}>{children}</Preferences>;
}
