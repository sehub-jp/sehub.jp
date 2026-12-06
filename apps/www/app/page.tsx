import { Button } from "@sehub/ui/button";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-start justify-center gap-6 px-6">
      <h1 className="text-4xl font-semibold tracking-tight">Sehub</h1>
      <p className="text-neutral-600 dark:text-neutral-400">sehub.jp 主站</p>
      <div className="flex gap-3">
        <Button render={<a href="https://doc.sehub.jp" />}>文档</Button>
        <Button variant="outline" render={<a href="https://tool.sehub.jp" />}>工具</Button>
      </div>
    </main>
  );
}
