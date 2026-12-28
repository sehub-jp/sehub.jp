import { Suspense } from "react";
import { SearchForm } from "@sehub/ui/search-form";
import { CompanyResults } from "./company-results";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-16">
      <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">企業を探す</h1>
      <p className="mt-3 text-muted-foreground text-pretty">
        会社名、法人番号(13 桁)、インボイス登録番号(T + 13 桁)で検索します。適格請求書発行事業者(インボイス)かどうかも表示します。個人事業主は登録番号で検索してください。
      </p>

      <Suspense fallback={<SearchBox />}>
        <Search searchParams={searchParams} />
      </Suspense>

      <p className="mt-12 text-xs leading-relaxed text-muted-foreground">
        このサービスは、国税庁法人番号システム Web-API 機能および国税庁適格請求書発行事業者公表システム Web-API
        機能を利用して取得した情報をもとに作成しているが、サービスの内容は国税庁によって保証されたものではない。
        情報は国税庁法人番号公表サイトおよび国税庁適格請求書発行事業者公表サイトを加工して作成しています。
      </p>
    </main>
  );
}

async function Search({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw)?.trim().slice(0, 150) ?? "";
  return (
    <>
      <SearchBox defaultValue={q} />
      {q !== "" && (
        <Suspense fallback={<p className="mt-8 text-sm text-muted-foreground">検索しています…</p>}>
          <CompanyResults query={q} />
        </Suspense>
      )}
    </>
  );
}

function SearchBox({ defaultValue = "" }: { defaultValue?: string }) {
  return (
    <div className="mt-8">
      <SearchForm defaultValue={defaultValue} label="会社名・法人番号・登録番号" placeholder="例: トヨタ自動車 / 1180301018771 / T1180301018771" />
    </div>
  );
}
