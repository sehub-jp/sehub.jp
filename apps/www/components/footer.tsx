import { ReportBugLink } from "@sehub/ui/report-bug-link";
import { ThemeToggle } from "@sehub/ui/theme-toggle";
import { site } from "./site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span>© {site.name}</span>
          <a href="/privacy" className="hover:text-foreground">プライバシーポリシー</a>
          <a href="/terms" className="hover:text-foreground">利用規約</a>
          <ReportBugLink />
        </div>
        <ThemeToggle />
      </div>
    </footer>
  );
}
