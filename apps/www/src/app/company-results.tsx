import type { CompanyHit, InvoiceIssuer } from "@sehub/nta/search";
import { corporationKindLabel } from "@sehub/nta/search";
import Link from "next/link";
import { searchCompaniesCached } from "@/lib/company-search";

export const errorMessages: Record<string, string> = {
  too_many: "該当する法人が多すぎます。会社名をもう少し具体的にしてください。",
  rate_limited: "アクセスが集中しています。しばらくしてからもう一度お試しください。",
  no_app_id: "検索の設定が済んでいません。",
};

export async function CompanyResults({ query }: { query: string }) {
  const result = await searchCompaniesCached(query);

  if (result.status === "invalid_format") {
    return (
      <Notice>
        検索語を確認してください。法人番号は 13 桁の数字(検査用数字を含む)、インボイス登録番号は T と 13 桁の数字です。会社名は「株式会社」などを除いた部分を入れてください。
      </Notice>
    );
  }
  if (result.status === "not_found") return <Notice>該当する事業者が見つかりませんでした。インボイス登録番号の場合は、登録されていないか、番号が違う可能性があります。</Notice>;
  if (result.status === "error") {
    return <Notice>{errorMessages[result.reason] ?? "国税庁のサービスに接続できませんでした。しばらくしてからもう一度お試しください。"}</Notice>;
  }

  if (result.data.by === "invoice") {
    return <InvoiceOnlyResult issuer={result.data.issuer} active={result.data.active} />;
  }

  const { items, total, by } = result.data;
  return (
    <section aria-label="検索結果" className="mt-8">
      <p className="text-sm text-muted-foreground">
        {by === "number" ? "番号での検索結果" : `${total.toLocaleString("ja-JP")} 件が該当`}
        {items.length < total && `(先頭の ${items.length} 件を表示。会社名を絞り込むと見つけやすくなります)`}
      </p>
      <ul className="mt-3 divide-y divide-border rounded-(--ui-radius) border border-border">
        {items.map((hit) => (
          <li key={hit.corporation.corporateNumber}>
            <CompanyRow hit={hit} query={query} />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** 法人番号を持たない事業者(個人事業主など)。インボイスの公表情報だけを出す。 */
export function InvoiceOnlyResult({ issuer, active }: { issuer: InvoiceIssuer; active: boolean }) {
  const kind = issuer.personKind === "individual" ? "個人事業者" : issuer.personKind === "corporation" ? "法人等" : "事業者";
  return (
    <section aria-label="検索結果" className="mt-8">
      <p className="text-sm text-muted-foreground">インボイス登録番号での検索結果(法人番号の情報はありません)</p>
      <div className="mt-3 flex flex-col gap-2 rounded-(--ui-radius) border border-border p-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-medium break-words">{issuer.name || "(名称は公表されていません)"}</h3>
          {issuer.tradeName && <p className="mt-1 text-sm text-muted-foreground break-words">屋号: {issuer.tradeName}</p>}
          {issuer.popularName && <p className="text-sm text-muted-foreground break-words">通称・旧姓: {issuer.popularName}</p>}
          {issuer.address && <p className="mt-1 text-sm text-muted-foreground break-words">{issuer.address}</p>}
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            {issuer.registrationNumber} ・ {kind} ・ 登録日 {issuer.registrationDate}
          </p>
          {(issuer.expireDate || issuer.disposalDate) && (
            <p className="text-xs text-muted-foreground">
              {issuer.expireDate && `失効日 ${issuer.expireDate}`}
              {issuer.expireDate && issuer.disposalDate && " ・ "}
              {issuer.disposalDate && `取消日 ${issuer.disposalDate}`}
            </p>
          )}
        </div>
        <div className="shrink-0">
          {active ? <Badge tone="ok">適格請求書発行事業者</Badge> : <Badge tone="warn">適格請求書発行事業者(登録失効・取消)</Badge>}
        </div>
      </div>
    </section>
  );
}

/** 国内の所在地(〒付き)。国内の所在地がなく国外所在地だけの法人は、国外所在地。 */
export function formatAddress(c: CompanyHit["corporation"]): string {
  const domestic = `${c.prefecture}${c.city}${c.street}`;
  if (!domestic) return c.outsideAddress ?? "";
  const post = c.postCode.replace(/^(\d{3})(\d{4})$/, "$1-$2");
  return post ? `〒${post} ${domestic}` : domestic;
}

function CompanyRow({ hit: { corporation: c, invoice }, query }: { hit: CompanyHit; query: string }) {
  const address = formatAddress(c);
  return (
    <div className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h3 className="font-medium break-words">
          <Link
            href={`/company/${c.corporateNumber}?q=${encodeURIComponent(query)}`}
            className="underline-offset-4 hover:underline"
          >
            {c.name}
          </Link>
        </h3>
        {c.furigana && <p className="text-xs text-muted-foreground">{c.furigana}</p>}
        <p className="mt-1 text-sm text-muted-foreground break-words">{address}</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          法人番号 {c.corporateNumber} ・ {corporationKindLabel(c.kind)}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
        {c.closeDate && <Badge tone="warn">登記記録閉鎖({c.closeDate})</Badge>}
        <InvoiceBadge invoice={invoice} closed={!!c.closeDate} />
      </div>
    </div>
  );
}

export function InvoiceBadge({ invoice, closed }: { invoice: CompanyHit["invoice"]; closed: boolean }) {
  if (closed) return null;
  switch (invoice.status) {
    case "registered":
      return (
        <>
          <Badge tone="ok">適格請求書発行事業者</Badge>
          <span className="font-mono text-xs text-muted-foreground">{invoice.number}</span>
        </>
      );
    case "inactive":
      return (
        <>
          <Badge tone="warn">適格請求書発行事業者(登録失効・取消)</Badge>
          <span className="font-mono text-xs text-muted-foreground">{invoice.number}</span>
        </>
      );
    case "none":
      return <Badge tone="muted">適格請求書発行事業者ではない</Badge>;
    case "unknown":
      return <Badge tone="muted">インボイス登録は確認できませんでした</Badge>;
  }
}

const tones = {
  ok: "bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
  warn: "bg-amber-500/15 text-amber-700 dark:text-amber-400",
  muted: "bg-muted text-muted-foreground",
} as const;

export function Badge({ tone, children }: { tone: keyof typeof tones; children: React.ReactNode }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Notice({ children }: { children: React.ReactNode }) {
  return <p className="mt-8 rounded-(--ui-radius) border border-border p-4 text-sm text-muted-foreground">{children}</p>;
}
