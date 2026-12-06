"use client";

import { Preferences } from "@ui-sdk/react/preferences";
import type { ReactNode } from "react";
import { colorScheme } from "./preferences";

const preferences = [colorScheme];

/** Wrap the app once (in the root layout) so the saved color scheme is applied. */
export function SitePreferences({ children }: { children: ReactNode }) {
  return <Preferences preferences={preferences}>{children}</Preferences>;
}
