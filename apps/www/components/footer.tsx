import { ThemeToggle } from "@sehub/ui/theme-toggle";
import { site } from "./site";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-sm text-muted-foreground">
        <span>© {site.name}</span>
        <nav className="flex items-center gap-5">
          <a href={site.docUrl} className="hover:text-foreground">ドキュメント</a>
          <a href={site.toolUrl} className="hover:text-foreground">ツール</a>
          <a href={site.githubUrl} className="hover:text-foreground">GitHub</a>
          <ThemeToggle />
        </nav>
      </div>
    </footer>
  );
}
