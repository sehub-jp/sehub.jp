"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { useTransition } from "react";
import { roleLabel, type CompanyRole } from "@/lib/company-labels";
import { switchCompany } from "./actions";

export type SwitcherCompany = { id: string; name: string; role: CompanyRole };

/** サイドバーの上の、今見ている会社。複数の会社に属していれば切り替えられる。 */
export function CompanySwitcher({ companies, currentId }: { companies: SwitcherCompany[]; currentId: string }) {
  const [pending, start] = useTransition();
  const current = companies.find((c) => c.id === currentId);
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-2 text-sm">
      {companies.length > 1 ? (
        <select
          aria-label="会社を切り替える"
          value={currentId}
          disabled={pending}
          onChange={(e) => {
            const id = e.target.value;
            start(() => switchCompany(id));
          }}
          className="h-8 w-full rounded-md border border-border bg-background px-1"
        >
          {companies.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      ) : (
        <p className="truncate px-1 font-medium" title={current?.name}>
          {current?.name}
        </p>
      )}
      {current && <p className="px-1 text-xs text-muted-foreground">{roleLabel[current.role]}</p>}
      <Link href="/companies/new" className="flex items-center gap-1 px-1 text-xs text-muted-foreground hover:text-foreground [&_svg]:size-3">
        <PlusIcon aria-hidden="true" />
        会社を追加する
      </Link>
    </div>
  );
}
