import type { SVGProps } from "react";

/** Sehub mark: a square with a blocky "S". Follows the theme (inverts in dark mode). */
export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" width="24" height="24" role="img" aria-label="Sehub" {...props}>
      <rect width="32" height="32" fill="var(--ui-foreground)" />
      <g fill="var(--ui-background)">
        <rect x="8" y="8" width="16" height="4" />
        <rect x="8" y="8" width="4" height="8" />
        <rect x="8" y="14" width="16" height="4" />
        <rect x="20" y="14" width="4" height="10" />
        <rect x="8" y="20" width="16" height="4" />
      </g>
    </svg>
  );
}
