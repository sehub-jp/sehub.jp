export function Header() {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <a href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-6 place-items-center bg-foreground text-xs text-background">S</span>
          Sehub <span className="font-normal text-muted-foreground">Tools</span>
        </a>
        <nav className="flex gap-5 text-sm text-muted-foreground">
          <a href="https://sehub.jp" className="hover:text-foreground">ホーム</a>
          <a href="https://doc.sehub.jp" className="hover:text-foreground">ドキュメント</a>
        </nav>
      </div>
    </header>
  );
}
