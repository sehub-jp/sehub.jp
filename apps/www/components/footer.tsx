import { ThemeToggle } from "@sehub/ui/theme-toggle";
import { site } from "./site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <span>© {site.name}</span>
        <ThemeToggle />
      </div>
    </footer>
  );
}
