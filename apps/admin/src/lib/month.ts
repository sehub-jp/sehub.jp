// 月(YYYY-MM)の計算。純粋な関数だけ。

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function isMonth(value: string | undefined | null): value is string {
  return typeof value === "string" && MONTH.test(value);
}

/** その月の 1 日(YYYY-MM-DD)。 */
export const monthStart = (month: string) => `${month}-01`;

/** その月の末日(YYYY-MM-DD)。 */
export function monthEnd(month: string): string {
  const [y, m] = month.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${month}-${String(last).padStart(2, "0")}`;
}

/** n か月ずらした月。 */
export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export const monthLabel = (month: string) => `${month.slice(0, 4)}年${Number(month.slice(5))}月`;

/** 契約の期間が、その月と重なるか。 */
export function overlapsMonth(c: { start_date: string; end_date: string | null }, month: string): boolean {
  return c.start_date <= monthEnd(month) && (c.end_date === null || c.end_date >= monthStart(month));
}

/** 支払期限の既定(対象月の翌月末、または翌々月末)。 */
export function defaultDueDate(month: string, terms: "end_of_next_month" | "end_of_month_after_next"): string {
  return monthEnd(shiftMonth(month, terms === "end_of_next_month" ? 1 : 2));
}

/** 2026-06-30 → 2026年6月30日 */
export function jpDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}年${m}月${d}日`;
}
