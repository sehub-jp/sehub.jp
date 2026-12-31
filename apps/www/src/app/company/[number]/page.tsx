import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  corporationKindLabel,
  corporationProcessLabel,
  type CompanyHit,
  type CorporationHistoryEntry,
} from "@sehub/nta/search";
import {
  Timeline,
  TimelineConnector,
  TimelineDescription,
  TimelineItem,
  TimelineMarker,
  TimelineTime,
  TimelineTitle,
} from "@sehub/ui/timeline";
import { companyHistoryCached, searchCompaniesCached } from "@/lib/company-search";
import { Badge, errorMessages, formatAddress, InvoiceBadge, InvoiceOnlyResult, Notice } from "../../company-results";

export const metadata: Metadata = { title: "企業情報" };

export default function CompanyPage({ params, searchParams }: PageProps<"/company/[number]">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <Suspense fallback={<p className="text-sm text-muted-foreground">読み込み中…</p>}>
        <Detail params={params} searchParams={searchParams} />
      </Suspense>
      <p className="mt-10 text-xs text-muted-foreground">
        このサービスは、国税庁法人番号システム Web-API 機能・適格請求書発行事業者公表システム Web-API
        機能を利用して取得した情報をもとに作成していますが、サービスの内容は国税庁によって保証されたものではありません。
      </p>
    </main>
  );
}

async function Detail({
  params,
  searchParams,
}: Pick<PageProps<"/company/[number]">, "params" | "searchParams">) {
  const { number } = await params;
  const sp = await searchParams;
  // 検索から来たときだけ、元の検索語に戻れるようにする(任意の値は検索語としてエンコードするだけ)
  const q = typeof sp.q === "string" ? sp.q.slice(0, 150) : "";
  const back = q ? `/?q=${encodeURIComponent(q)}` : "/";

  // 法人番号(13桁)か、インボイス登録番号(T + 13桁)だけを受け付ける
  if (!/^(\d{13}|T\d{13})$/.test(number)) notFound();

  const result = await searchCompaniesCached(number);
  if (result.status === "not_found" || result.status === "invalid_format") notFound();

  return (
    <>
      <Link href={back} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        ← 検索結果に戻る
      </Link>
      {result.status === "error" ? (
        <Notice>{errorMessages[result.reason] ?? "国税庁のサービスに接続できませんでした。しばらくしてからもう一度お試しください。"}</Notice>
      ) : result.data.by === "invoice" ? (
        <InvoiceOnlyResult issuer={result.data.issuer} active={result.data.active} />
      ) : result.data.items[0] ? (
        <CompanyDetail hit={result.data.items[0]} />
      ) : (
        notFound()
      )}
    </>
  );
}

function CompanyDetail({ hit: { corporation: c, invoice } }: { hit: CompanyHit }) {
  const rows: [string, React.ReactNode][] = [
    ["法人番号", <span key="n" className="font-mono">{c.corporateNumber}</span>],
    ["法人種別", corporationKindLabel(c.kind)],
    ["所在地", formatAddress(c)],
    ["法人番号の指定日", c.assignmentDate || "—"],
  ];
  if (c.closeDate) rows.push(["登記記録の閉鎖", `${c.closeDate}${c.closeCause ? `(原因コード ${c.closeCause})` : ""}`]);

  const invoiceRows: [string, React.ReactNode][] = [];
  if (invoice.status === "registered" || invoice.status === "inactive") {
    invoiceRows.push(["登録番号", <span key="i" className="font-mono">{invoice.number}</span>]);
    invoiceRows.push(["登録日", invoice.registrationDate]);
    if (invoice.status === "inactive") {
      if (invoice.expireDate) invoiceRows.push(["失効日", invoice.expireDate]);
      if (invoice.disposalDate) invoiceRows.push(["取消日", invoice.disposalDate]);
    }
  }

  return (
    <article className="mt-6">
      <h1 className="text-2xl font-semibold break-words">{c.name}</h1>
      {c.furigana && <p className="mt-1 text-sm text-muted-foreground">{c.furigana}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {c.closeDate && <Badge tone="warn">登記記録閉鎖</Badge>}
        <InvoiceBadge invoice={invoice} closed={!!c.closeDate} />
      </div>

      <Section title="法人番号の公表情報" rows={rows} />
      {!c.closeDate && (
        <Section
          title="適格請求書発行事業者(インボイス)"
          rows={invoiceRows}
          empty={
            invoice.status === "none"
              ? "適格請求書発行事業者として登録されていません。"
              : "インボイスの登録状況を確認できませんでした。"
          }
        />
      )}
      <Suspense fallback={<p className="mt-8 text-sm text-muted-foreground">履歴を読み込み中…</p>}>
        <History corporateNumber={c.corporateNumber} />
      </Suspense>
    </article>
  );
}

function Section({
  title,
  rows,
  empty,
}: {
  title: string;
  rows: [string, React.ReactNode][];
  empty?: string;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-sm font-medium">{title}</h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <dl className="mt-2 divide-y divide-border rounded-(--ui-radius) border border-border text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[8rem_1fr] gap-2 p-3 sm:grid-cols-[12rem_1fr]">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="break-words">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

async function History({ corporateNumber }: { corporateNumber: string }) {
  const result = await companyHistoryCached(corporateNumber);
  return (
    <section className="mt-8">
      <h2 className="text-sm font-medium">変更履歴</h2>
      {result.status === "unavailable" ? (
        <p className="mt-2 text-sm text-muted-foreground">履歴を取得できませんでした。しばらくしてからもう一度お試しください。</p>
      ) : (
        <Timeline aria-label="変更履歴" className="mt-3">
          {result.entries.map((e, i) => (
            <HistoryEntry key={i} entry={e} />
          ))}
        </Timeline>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        法人番号の公表情報に記録された、名称・所在地などの変更です。登記の履歴そのものではありません。
      </p>
    </section>
  );
}

function HistoryEntry({ entry: e }: { entry: CorporationHistoryEntry }) {
  const address = `${e.prefecture}${e.city}${e.street}`;
  return (
    <TimelineItem status={e.latest ? "current" : undefined}>
      <TimelineMarker />
      <TimelineConnector />
      <TimelineTitle>
        {corporationProcessLabel(e.process)}
        {e.corrected && <Badge tone="muted">訂正</Badge>}
      </TimelineTitle>
      <TimelineTime dateTime={e.changeDate}>
        {formatDate(e.changeDate)}
        {e.latest && <Badge tone="ok">現在</Badge>}
      </TimelineTime>
      <TimelineDescription>
        <p>{e.name}</p>
        <p className="text-muted-foreground">{address}</p>
        {e.changeCause && <p className="mt-1 text-xs text-muted-foreground">{e.changeCause}</p>}
      </TimelineDescription>
    </TimelineItem>
  );
}

/** 2018-04-02 → 2018年4月2日 */
function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : iso;
}
