/** Sehub mark: a square with a blocky "S". Follows the Fumadocs theme. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" width="22" height="22" role="img" aria-label="Sehub" className={className}>
      <rect width="32" height="32" fill="currentColor" />
      <g fill="var(--color-fd-background)">
        <rect x="8" y="8" width="16" height="4" />
        <rect x="8" y="8" width="4" height="8" />
        <rect x="8" y="14" width="16" height="4" />
        <rect x="20" y="14" width="4" height="10" />
        <rect x="8" y="20" width="16" height="4" />
      </g>
    </svg>
  );
}
