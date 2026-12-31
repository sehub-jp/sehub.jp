import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  closeCauseLabel,
  corporationKindLabel,
  corporationProcessLabel,
  invoiceProcessLabel,
  type CompanyHit,
  type CorporationHistoryEntry,
  type InvoiceHistoryEntry,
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
import { companyHistoryCached, invoiceHistoryCached, searchCompaniesCached } from "@/lib/company-search";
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
        <>
          <InvoiceOnlyResult issuer={result.data.issuer} active={result.data.active} />
          <Histories corporateNumber={null} invoiceNumber={result.data.issuer.registrationNumber} />
        </>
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
  ];
  // 国内の所在地があるうえで、国外所在地もある(外国会社など)ときは別の行にする
  if (c.outsideAddress && c.prefecture + c.city + c.street) rows.push(["国外所在地", c.outsideAddress]);
  rows.push(["法人番号の指定日", c.assignmentDate || "—"]);
  if (c.closeDate) {
    const cause = closeCauseLabel(c.closeCause);
    rows.push(["登記記録の閉鎖", `${c.closeDate}${cause ? `(${cause})` : c.closeCause ? `(事由コード ${c.closeCause})` : ""}`]);
  }
  if (c.successor) rows.push(["承継先の法人番号", <SuccessorLink key="s" number={c.successor} />]);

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
      <Histories
        corporateNumber={c.corporateNumber}
        invoiceNumber={invoice.status === "registered" || invoice.status === "inactive" ? invoice.number : null}
      />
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

type HistoryItem =
  | { source: "corporation"; date: string; entry: CorporationHistoryEntry }
  | { source: "invoice"; date: string; entry: InvoiceHistoryEntry; prev: InvoiceHistoryEntry | null };

/** 法人番号の変更履歴とインボイス登録の履歴を、日付の新しい順に 1 本の時系列にする。 */
function Histories(props: { corporateNumber: string | null; invoiceNumber: string | null }) {
  return (
    <Suspense fallback={<p className="mt-8 text-sm text-muted-foreground">履歴を読み込み中…</p>}>
      <HistoriesTimeline {...props} />
    </Suspense>
  );
}

async function HistoriesTimeline({
  corporateNumber,
  invoiceNumber,
}: {
  corporateNumber: string | null;
  invoiceNumber: string | null;
}) {
  const [corp, inv] = await Promise.all([
    corporateNumber ? companyHistoryCached(corporateNumber) : null,
    invoiceNumber ? invoiceHistoryCached(invoiceNumber) : null,
  ]);
  const items: HistoryItem[] = [
    ...(corp?.status === "found"
      ? corp.entries.map((entry): HistoryItem => ({ source: "corporation", date: entry.changeDate, entry }))
      : []),
    ...(inv?.status === "found"
      ? // 新しい順なので、次の要素が 1 つ前の状態。「公表内容の変更」で何が変わったかを比べるのに使う。
        inv.entries.map((entry, i): HistoryItem => ({
          source: "invoice",
          date: entry.date,
          entry,
          prev: inv.entries[i + 1] ?? null,
        }))
      : []),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const failed = corp?.status === "unavailable" || inv?.status === "unavailable";
  // 国税庁のデータの基準日(応答に付いている最終更新日)
  const asOf = [
    corp?.status === "found" && corp.lastUpdate ? `法人番号 ${formatDate(corp.lastUpdate)}` : null,
    inv?.status === "found" && inv.lastUpdate ? `インボイス ${formatDate(inv.lastUpdate)}` : null,
  ].filter(Boolean);

  return (
    <section className="mt-8">
      <h2 className="text-sm font-medium">履歴</h2>
      {items.length > 0 && (
        <Timeline aria-label="履歴" className="mt-3">
          {items.map((item, i) => (
            <HistoryTimelineItem key={`${item.source}-${i}`} item={item} first={i === 0} />
          ))}
        </Timeline>
      )}
      {failed && (
        <p className="mt-2 text-sm text-muted-foreground">
          {items.length > 0 ? "一部の" : ""}履歴を取得できませんでした。しばらくしてからもう一度お試しください。
        </p>
      )}
      <p className="mt-4 text-xs text-muted-foreground">
        法人番号の公表情報に記録された名称・所在地などの変更と、適格請求書発行事業者公表サイトに記録された登録・変更・失効・取消をまとめて表示しています。登記の履歴そのものではありません。
        {asOf.length > 0 && <> 国税庁のデータの最終更新日: {asOf.join(" ・ ")}。</>}
      </p>
    </section>
  );
}

function HistoryTimelineItem({ item, first }: { item: HistoryItem; first: boolean }) {
  const e = item.entry;
  const label =
    item.source === "corporation"
      ? `法人番号 ・ ${corporationProcessLabel(item.entry.process)}`
      : `インボイス ・ ${invoiceProcessLabel(item.entry.process)}`;
  return (
    // 「現在」は時系列の先頭(いちばん新しい 1 件)だけに付ける。
    <TimelineItem status={first ? "current" : undefined}>
      <TimelineMarker />
      <TimelineConnector />
      <TimelineTitle>
        {label}
        {e.corrected && <Badge tone="muted">訂正</Badge>}
      </TimelineTitle>
      <TimelineTime dateTime={item.date}>
        {formatDate(item.date)}
        {first && <Badge tone="ok">現在</Badge>}
      </TimelineTime>
      <TimelineDescription>
        {item.source === "corporation" ? (
          <CorporationHistoryBody entry={item.entry} />
        ) : (
          <InvoiceHistoryBody entry={item.entry} prev={item.prev} />
        )}
      </TimelineDescription>
    </TimelineItem>
  );
}

/** 合併などで事業を承継した法人への詳細ページのリンク。 */
function SuccessorLink({ number }: { number: string }) {
  return (
    <Link href={`/company/${number}`} className="font-mono underline underline-offset-4">
      {number}
    </Link>
  );
}

const mono = (v: string) => <span className="font-mono">{v}</span>;

/** 変更の種類ごとに、その変更に関係する内容だけを出す。 */
function CorporationHistoryBody({ entry: e }: { entry: CorporationHistoryEntry }) {
  const address = `${e.prefecture}${e.city}${e.street}` || (e.outsideAddress ?? "");
  const cause = e.changeCause && <p className="mt-1 text-xs text-muted-foreground">{e.changeCause}</p>;
  switch (e.process) {
    case "01": // 新規指定
      return (
        <>
          <p>法人番号 {mono(e.corporateNumber)}</p>
          <p>{address}</p>
          {e.outsideAddress && address !== e.outsideAddress && <p>国外所在地: {e.outsideAddress}</p>}
        </>
      );
    case "11": // 名称の変更
      return (
        <>
          <p>{e.name}</p>
          {cause}
        </>
      );
    case "12": // 国内所在地の変更
      return (
        <>
          <p>{address}</p>
          {cause}
        </>
      );
    case "13": // 国外所在地の変更
      return (
        <>
          <p>{e.outsideAddress ?? address}</p>
          {cause}
        </>
      );
    case "21": // 閉鎖
    case "22": // 復活
    case "71": // 吸収合併
    case "72": {
      const reason = closeCauseLabel(e.closeCause);
      return (
        <>
          {reason && <p>{reason}</p>}
          {e.successor && (
            <p>
              承継先 <SuccessorLink number={e.successor} />
            </p>
          )}
          {cause}
          {!reason && !e.successor && !cause && <p className="text-muted-foreground">{e.name}</p>}
        </>
      );
    }
    default:
      return (
        <>
          <p>{e.name}</p>
          <p className="text-muted-foreground">{address}</p>
          {cause}
        </>
      );
  }
}

/** 登録番号は必ず出す。「公表内容の変更」は、そのうえで 1 つ前の状態と比べ、変わった項目だけを足す。 */
function InvoiceHistoryBody({ entry: e, prev }: { entry: InvoiceHistoryEntry; prev: InvoiceHistoryEntry | null }) {
  if (e.process === "02") {
    const fields: [string, string, string | null | undefined][] = [
      ["名称", e.name, prev?.name],
      ["所在地", e.address, prev?.address],
      ["屋号", e.tradeName ?? "", prev ? (prev.tradeName ?? "") : undefined],
      ["通称・旧姓", e.popularName ?? "", prev ? (prev.popularName ?? "") : undefined],
    ];
    // 前の状態がなければ、あるものを全部出す。あれば、値が変わったものだけ(消えた項目は「なし」)。
    const changed = fields.filter(([, now, before]) => (before === undefined ? now !== "" : now !== before));
    if (changed.length > 0) {
      return (
        <>
          <p>登録番号 {mono(e.registrationNumber)}</p>
          {changed.map(([label, now]) => (
            <p key={label}>
              <span className="text-muted-foreground">{label}: </span>
              {now || "(なし)"}
            </p>
          ))}
        </>
      );
    }
  }
  return (
    <p>
      登録番号 {mono(e.registrationNumber)}
      {e.process === "01" && e.registrationDate && (
        <span className="text-muted-foreground"> ・ 登録日 {formatDate(e.registrationDate)}</span>
      )}
    </p>
  );
}

/** 2018-04-02 → 2018年4月2日 */
function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[1]}年${Number(m[2])}月${Number(m[3])}日` : iso;
}
