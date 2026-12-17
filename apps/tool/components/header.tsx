import { GitHubLink } from "@sehub/ui/github-link";
import { AuthButton } from "@sehub/auth/auth-button";
import { Logo } from "@sehub/ui/logo";
export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Logo />
          Sehub <span className="font-normal text-muted-foreground">Tools</span>
        </a>
        <nav className="flex items-center gap-5 text-sm text-muted-foreground">
          <a href="https://sehub.jp" className="hover:text-foreground">ホーム</a>
          <a href="https://doc.sehub.jp" className="hover:text-foreground">ドキュメント</a>
          <a href="https://sehub.jp/companies" className="hover:text-foreground">企業</a>
          <AuthButton className="hover:text-foreground" />
          <GitHubLink href="https://github.com/sehub-jp/sehub.jp" />
        </nav>
      </div>
    </header>
  );
}
