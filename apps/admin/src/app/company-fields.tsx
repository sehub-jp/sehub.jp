"use client";

import { TextField } from "@sehub/ui/auth-form";
import type { CompanyKind } from "@/lib/company-labels";

export type CompanyDefaults = { name: string; kind: CompanyKind; corporateNumber: string; invoiceNumber: string };

/** 会社の入力欄(作成と編集で共通)。 */
export function CompanyFields({ defaults, onKindChange }: { defaults: CompanyDefaults; onKindChange?: (kind: CompanyKind) => void }) {
  return (
    <>
      <TextField label="名前(会社名・屋号)" name="name" required maxLength={100} defaultValue={defaults.name} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium">種別</legend>
        {(
          [
            ["individual", "個人事業主"],
            ["corporation", "法人"],
          ] as const
        ).map(([value, label]) => (
          <label key={value} className="flex items-center gap-2 text-sm">
            <input type="radio" name="kind" value={value} defaultChecked={defaults.kind === value} onChange={() => onKindChange?.(value)} className="accent-(--ui-foreground)" />
            {label}
          </label>
        ))}
      </fieldset>
      <TextField
        label="法人番号(法人のみ・任意)"
        name="corporateNumber"
        maxLength={20}
        defaultValue={defaults.corporateNumber}
        description="13 桁。自己申告で、国税庁との照合はしていません。"
      />
      <TextField
        label="インボイス登録番号(任意)"
        name="invoiceNumber"
        maxLength={20}
        defaultValue={defaults.invoiceNumber}
        description="T + 13 桁。法人は T + 法人番号になります。"
      />
    </>
  );
}
