import type { Metadata } from "next";
import { Suspense } from "react";
import { kindLabel, requireCompany, roleLabel } from "@/lib/company";
import { EditCompanyForm } from "./edit-form";

export const metadata: Metadata = { title: "会社" };

export default function CompanyPage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">会社</h1>
      <Suspense fallback={null}>
        <Body />
      </Suspense>
    </main>
  );
}

async function Body() {
  const { current: c } = await requireCompany();
  const canEdit = c.role === "owner" || c.role === "admin";
  return (
    <>
      <p className="mt-2 mb-8 text-sm text-muted-foreground">あなたの役割: {roleLabel[c.role]}</p>
      {canEdit ? (
        // 会社を切り替えたときに、入力欄が前の会社の値のまま残らないよう key を付ける。
        <EditCompanyForm
          key={c.id}
          defaults={{ name: c.name, kind: c.kind, corporateNumber: c.corporate_number ?? "", invoiceNumber: c.invoice_number ?? "" }}
        />
      ) : (
        <dl className="grid max-w-md grid-cols-[8rem_1fr] gap-x-4 gap-y-3 text-sm">
          <dt className="text-muted-foreground">名前</dt>
          <dd>{c.name}</dd>
          <dt className="text-muted-foreground">種別</dt>
          <dd>{kindLabel[c.kind]}</dd>
          <dt className="text-muted-foreground">法人番号</dt>
          <dd>{c.corporate_number ?? "—"}</dd>
          <dt className="text-muted-foreground">インボイス登録番号</dt>
          <dd>{c.invoice_number ?? "—"}</dd>
        </dl>
      )}
    </>
  );
}
