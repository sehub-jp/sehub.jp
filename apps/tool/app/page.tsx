import { Button } from "@sehub/ui/button";
import { Input } from "@sehub/ui/input";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center gap-6 px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Sehub Tools</h1>
      <div className="flex gap-3">
        <Input placeholder="Search tools" />
        <Button>Search</Button>
      </div>
    </main>
  );
}
