import { GitHubLink } from "@sehub/ui/github-link";
import { AuthButton } from "@sehub/auth/auth-button";
import { Logo } from "@sehub/ui/logo";
import { site } from "./site";

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          {site.name}
        </a>
        <nav className="flex items-center gap-5 text-sm text-muted-foreground">
          <a href={site.docUrl} className="hover:text-foreground">ドキュメント</a>
          <a href={site.toolUrl} className="hover:text-foreground">ツール</a>
          <a href="/companies" className="hover:text-foreground">企業</a>
          <AuthButton className="hover:text-foreground" />
          <GitHubLink href={site.githubUrl} />
        </nav>
      </div>
    </header>
  );
}
