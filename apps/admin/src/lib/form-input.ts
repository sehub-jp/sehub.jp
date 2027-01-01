// 契約・取引先・技術者のフォームの入力を確かめる。DB にも同じ制約があるが、ここで分かりやすい日本語の案内を返す。
import { invoiceMatchesCorporateNumber, isValidCorporateNumber, isValidInvoiceNumberFormat, normalizeNumber } from "@sehub/nta/number";

export const str = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

/** フォームの値を文字列のまま返す(失敗したとき、入力を残すため)。 */
export function valuesOf(fd: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, str(fd, k)]));
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
export function isDate(value: string): boolean {
  return DATE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`)) && new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
}

/** 空なら null。整数でなければ undefined(エラー)。`1,000` のようなカンマは許す。 */
export function parseInt0(value: string, max: number): number | null | undefined {
  const v = value.normalize("NFKC").replace(/[,\s]/g, "");
  if (v === "") return null;
  if (!/^\d+$/.test(v)) return undefined;
  const n = Number(v);
  return n <= max ? n : undefined;
}

/** 空なら null。小数第 1 位までの数でなければ undefined(エラー)。 */
export function parseHours(value: string): number | null | undefined {
  const v = value.normalize("NFKC").replace(/\s/g, "");
  if (v === "") return null;
  if (!/^\d+(\.\d)?$/.test(v)) return undefined;
  const n = Number(v);
  return n <= 744 ? n : undefined;
}

export function parseClient(fd: FormData):
  | { value: { name: string; corporateNumber: string | null; invoiceNumber: string | null; address: string | null; note: string | null } }
  | { error: string } {
  const name = str(fd, "name");
  const corporate = normalizeNumber(str(fd, "corporateNumber"));
  const invoice = normalizeNumber(str(fd, "invoiceNumber"));
  const address = str(fd, "address");
  const note = str(fd, "note");
  if (!name || name.length > 100) return { error: "名前は 1〜100 文字で入力してください。" };
  if (corporate && !isValidCorporateNumber(corporate)) return { error: "法人番号が正しくありません(13 桁の数字)。" };
  if (invoice && !isValidInvoiceNumberFormat(invoice)) return { error: "インボイス登録番号が正しくありません(T と 13 桁の数字)。" };
  if (corporate && invoice && !invoiceMatchesCorporateNumber(invoice, corporate)) {
    return { error: "法人のインボイス登録番号は、T + 法人番号になります。" };
  }
  if (address.length > 200) return { error: "住所は 200 文字までです。" };
  if (note.length > 1000) return { error: "メモは 1000 文字までです。" };
  return { value: { name, corporateNumber: corporate || null, invoiceNumber: invoice || null, address: address || null, note: note || null } };
}

export function parseEngineer(fd: FormData):
  | { value: { name: string; kind: string; partnerName: string | null; note: string | null; active: boolean } }
  | { error: string } {
  const name = str(fd, "name");
  const kind = str(fd, "kind");
  const partnerName = str(fd, "partnerName");
  const note = str(fd, "note");
  if (!name || name.length > 100) return { error: "名前は 1〜100 文字で入力してください。" };
  if (!["employee", "freelancer", "partner"].includes(kind)) return { error: "区分を選んでください。" };
  if (partnerName && kind !== "partner") return { error: "協力会社名は、区分が「協力会社の人」のときだけ入力できます。" };
  if (partnerName.length > 100) return { error: "協力会社名は 100 文字までです。" };
  if (note.length > 1000) return { error: "メモは 1000 文字までです。" };
  return { value: { name, kind, partnerName: partnerName || null, note: note || null, active: fd.get("active") === "on" } };
}

export type ContractInput = {
  clientId: string;
  engineerId: string;
  kind: string;
  title: string;
  start: string;
  end: string | null;
  renewal: string;
  note: string | null;
  unitPrice: number;
  lower: number | null;
  upper: number | null;
  excess: number | null;
  deduction: number | null;
};

const UUID = /^[0-9a-f-]{36}$/i;

export function parseContract(fd: FormData): { value: ContractInput } | { error: string } {
  const clientId = str(fd, "clientId");
  const engineerId = str(fd, "engineerId");
  const kind = str(fd, "kind");
  const title = str(fd, "title");
  const start = str(fd, "start");
  const end = str(fd, "end");
  const renewal = str(fd, "renewal") || "undecided";
  const note = str(fd, "note");
  const unitPrice = parseInt0(str(fd, "unitPrice"), 100_000_000);
  const lower = parseHours(str(fd, "lower"));
  const upper = parseHours(str(fd, "upper"));
  const excess = parseInt0(str(fd, "excess"), 1_000_000);
  const deduction = parseInt0(str(fd, "deduction"), 1_000_000);

  if (!title || title.length > 100) return { error: "案件名は 1〜100 文字で入力してください。" };
  if (!UUID.test(clientId)) return { error: "取引先を選んでください。" };
  if (!UUID.test(engineerId)) return { error: "技術者を選んでください。" };
  if (!["quasi_mandate", "dispatch", "contract"].includes(kind)) return { error: "契約の種類を選んでください。" };
  if (!isDate(start)) return { error: "開始日を入力してください。" };
  if (end && !isDate(end)) return { error: "終了日の形式が正しくありません。" };
  if (end && end < start) return { error: "終了日は開始日より後にしてください。" };
  if (!["undecided", "renew", "end"].includes(renewal)) return { error: "更新の方針を選んでください。" };
  if (unitPrice === undefined || unitPrice === null) return { error: "月額単価を、円の整数で入力してください。" };
  if (lower === undefined || upper === undefined) return { error: "精算幅は、0〜744 の数(小数第 1 位まで)で入力してください。" };
  if (lower !== null && upper !== null && lower > upper) return { error: "精算幅の下限は、上限以下にしてください。" };
  if (excess === undefined || deduction === undefined) return { error: "超過単価・控除単価は、円の整数で入力してください。" };
  if (note.length > 1000) return { error: "メモは 1000 文字までです。" };

  return { value: { clientId, engineerId, kind, title, start, end: end || null, renewal, note: note || null, unitPrice, lower, upper, excess, deduction } };
}
