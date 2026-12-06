"use client";

import { Button } from "@sehub/ui/button";
import { Input, InputClear, InputGroup } from "@sehub/ui/input";
import { useMemo, useState } from "react";
import { categories, tools, type Category } from "@/lib/tools";

export function ToolBrowser() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter(
      (t) =>
        (category === "all" || t.category === category) &&
        (!q || `${t.name} ${t.description} ${t.slug}`.toLowerCase().includes(q)),
    );
  }, [query, category]);

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <InputGroup className="sm:w-80">
          <Input
            type="search"
            aria-label="ツールを検索"
            placeholder="ツールを検索"
            value={query}
            onValueChange={setQuery}
          />
          <InputClear aria-label="検索をクリア">×</InputClear>
        </InputGroup>
        <div className="flex flex-wrap gap-2" role="group" aria-label="カテゴリ">
          {[{ id: "all" as const, label: "すべて" }, ...categories].map((c) => (
            <Button
              key={c.id}
              data-variant={category === c.id ? "solid" : undefined}
              aria-pressed={category === c.id}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </Button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="mt-16 text-center text-muted-foreground">該当するツールがありません。</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((t) => {
            const body = (
              <>
                <span className="font-mono text-xs text-muted-foreground">
                  {categories.find((c) => c.id === t.category)?.label}
                </span>
                <h3 className="mt-2 font-semibold">{t.name}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>
                {!t.ready && <span className="mt-4 block text-xs text-muted-foreground">準備中</span>}
              </>
            );
            return (
              <li key={t.slug} className="border border-border bg-background">
                {t.ready ? (
                  <a href={`/${t.slug}`} className="block h-full p-6 transition-colors hover:bg-muted">
                    {body}
                  </a>
                ) : (
                  <div className="h-full p-6 opacity-60">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
