import { Button } from "@sehub/ui/button";
import { site } from "./site";

export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-6 place-items-center bg-foreground text-xs text-background">S</span>
          {site.name}
        </a>
        <nav className="flex items-center gap-1 text-sm">
          <a href="#products" className="hidden px-3 py-1.5 text-muted-foreground hover:text-foreground sm:block">
            プロダクト
          </a>
          <a href="#features" className="hidden px-3 py-1.5 text-muted-foreground hover:text-foreground sm:block">
            特長
          </a>
          <Button render={<a href={site.docUrl} />}>ドキュメント</Button>
        </nav>
      </div>
    </header>
  );
}
