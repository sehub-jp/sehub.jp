import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { paymentTermsLabel } from "@/lib/company-labels";
import { requireCompany } from "@/lib/company";
import { todayJst, yen } from "@/lib/contracts";
import { defaultDueDate, jpDate, monthLabel } from "@/lib/month";
import { getSupabase } from "@/lib/supabase";
import { DeleteInvoiceButton, IssueForm, PaidForm, PrintButton, UnpaidButton } from "../invoice-forms";

export const metadata: Metadata = { title: "請求書" };

type Invoice = {
  id: string;
  month: string;
  status: "draft" | "issued" | "paid";
  invoice_number: string | null;
  issue_date: string | null;
  due_date: string | null;
  paid_date: string | null;
  subtotal: number;
  tax_rate: number;
  tax: number;
  total: number;
  issuer_name: string | null;
  issuer_postal_code: string | null;
  issuer_address: string | null;
  issuer_phone: string | null;
  issuer_invoice_number: string | null;
  issuer_bank_info: string | null;
  recipient_name: string | null;
  recipient_address: string | null;
  clients: { name: string; address?: string | null } | { name: string; address?: string | null }[] | null;
  invoice_lines: { id: string; position: number; description: string; detail: string | null; amount: number }[];
};
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default function InvoicePage({ params }: PageProps<"/invoices/[id]">) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6 py-12 print:max-w-none print:p-0">
      <Suspense fallback={null}>
        <Body params={params} />
      </Suspense>
    </main>
  );
}

async function Body({ params }: { params: PageProps<"/invoices/[id]">["params"] }) {
  const { id } = await params;
  const { current } = await requireCompany();
  if (current.role === "member") notFound();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await getSupabase();
  const { data } = await supabase
    .from("invoices")
    .select("*, clients(name), invoice_lines(id, position, description, detail, amount)")
    .eq("company_id", current.id)
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const inv = data as unknown as Invoice;
  const draft = inv.status === "draft";
  const month = inv.month.slice(0, 7);
  const lines = [...inv.invoice_lines].sort((a, b) => a.position - b.position);

  // 下書きのあいだは、会社の今の設定を見せる(発行すると、そのときの内容が凍結される)。
  const issuer = draft
    ? { name: current.name, postal: current.postal_code, address: current.address, phone: current.phone, number: current.invoice_number, bank: current.bank_info }
    : { name: inv.issuer_name, postal: inv.issuer_postal_code, address: inv.issuer_address, phone: inv.issuer_phone, number: inv.issuer_invoice_number, bank: inv.issuer_bank_info };
  const recipient = inv.recipient_name ?? one(inv.clients)?.name ?? "—";
  const today = todayJst();
  const overdue = inv.status === "issued" && inv.due_date !== null && inv.due_date < today;

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 print:hidden">
        <Link href="/invoices" className="text-sm text-muted-foreground underline underline-offset-4">
          ← 請求の一覧
        </Link>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="border border-border px-2 py-0.5 text-xs">{{ draft: "下書き", issued: "発行済み", paid: "入金済み" }[inv.status]}</span>
          {overdue && <span className="text-xs font-medium text-(--ui-destructive)">支払期限を過ぎています</span>}
          {!draft && <PrintButton />}
        </div>

        {draft && (
          <div className="flex flex-col gap-4 border border-border p-4">
            <p className="text-xs text-muted-foreground">
              下書きです。内容を確かめて、発行してください(発行元は「会社」の設定、支払期限は {paymentTermsLabel[current.payment_terms]} が初期値です)。
            </p>
            {!current.invoice_number && (
              <p role="alert" className="text-xs text-(--ui-destructive)">
                インボイス登録番号が未設定です。このまま発行すると、適格請求書の要件を満たしません。
              </p>
            )}
            <IssueForm id={inv.id} issueDate={today} dueDate={defaultDueDate(month, current.payment_terms)} />
            <DeleteInvoiceButton id={inv.id} />
          </div>
        )}
        {inv.status === "issued" && (
          <div className="flex flex-col gap-3 border border-border p-4">
            <PaidForm id={inv.id} today={today} />
          </div>
        )}
        {inv.status === "paid" && (
          <div className="flex flex-wrap items-center gap-4 border border-border p-4 text-sm">
            <span>{inv.paid_date ? jpDate(inv.paid_date) : ""} に入金されました。</span>
            <UnpaidButton id={inv.id} />
          </div>
        )}
      </div>

      <article aria-label="請求書" className="border border-border bg-background p-8 text-sm print:border-0 print:p-0">
        <h1 className="mb-6 text-center text-2xl font-semibold tracking-widest">請 求 書</h1>

        <div className="mb-8 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="border-b border-foreground pb-1 text-base font-medium">{recipient} 御中</p>
            <p className="mt-4 text-xs text-muted-foreground">{monthLabel(month)}分のご請求</p>
            <p className="mt-4 text-xs text-muted-foreground">ご請求金額(税込)</p>
            <p className="text-2xl font-semibold">{yen(inv.total)}</p>
          </div>
          <div className="flex flex-col gap-0.5 sm:items-end sm:text-right">
            <p className="text-xs">請求書番号: {inv.invoice_number ?? "(発行時に付きます)"}</p>
            <p className="text-xs">発行日: {inv.issue_date ? jpDate(inv.issue_date) : "(発行時に決まります)"}</p>
            <p className="mt-3 text-base font-medium">{issuer.name}</p>
            {issuer.postal && <p className="text-xs">〒{issuer.postal}</p>}
            {issuer.address && <p className="text-xs">{issuer.address}</p>}
            {issuer.phone && <p className="text-xs">TEL {issuer.phone}</p>}
            <p className="text-xs">登録番号: {issuer.number ?? "—"}</p>
          </div>
        </div>

        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-y border-foreground text-left text-xs">
              <th className="py-2 font-medium">品名・内容</th>
              <th className="py-2 text-right font-medium">金額(税抜)</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id} className="border-b border-border align-top">
                <td className="py-2 pr-4">
                  <div>{l.description}</div>
                  {l.detail && <div className="text-xs text-muted-foreground">{l.detail}</div>}
                </td>
                <td className="py-2 text-right whitespace-nowrap">{yen(l.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="mt-4 ml-auto grid w-64 grid-cols-2 gap-y-1 text-sm">
          <dt>小計(税抜)</dt>
          <dd className="text-right">{yen(inv.subtotal)}</dd>
          <dt>消費税({inv.tax_rate}%)</dt>
          <dd className="text-right">{yen(inv.tax)}</dd>
          <dt className="border-t border-foreground pt-1 font-medium">合計(税込)</dt>
          <dd className="border-t border-foreground pt-1 text-right font-medium">{yen(inv.total)}</dd>
        </dl>

        <div className="mt-8 flex flex-col gap-3 text-xs">
          <p>支払期限: {inv.due_date ? jpDate(inv.due_date) : "(発行時に決まります)"}</p>
          {issuer.bank && (
            <div>
              <p className="font-medium">お振込先</p>
              <p className="whitespace-pre-wrap">{issuer.bank}</p>
            </div>
          )}
          <p className="text-muted-foreground">消費税は、請求書ごとに 1 回、税率ごとの合計額から端数を切り捨てて計算しています。</p>
        </div>
      </article>
    </>
  );
}
