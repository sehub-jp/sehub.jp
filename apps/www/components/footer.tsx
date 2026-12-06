import { ReportBugLink } from "@sehub/ui/report-bug-link";
import { ThemeToggle } from "@sehub/ui/theme-toggle";
import { site } from "./site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <div className="flex items-center gap-5">
          <span>© {site.name}</span>
          <ReportBugLink className="hover:text-foreground" />
        </div>
        <ThemeToggle />
      </div>
    </footer>
  );
}
