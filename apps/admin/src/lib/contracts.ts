// 契約・取引先・技術者の表示用のラベルと、日付の計算。ブラウザ側の部品からも読めるよう、サーバー専用のものは入れない。

export type ContractKind = "quasi_mandate" | "dispatch" | "contract";
export type RenewalPlan = "undecided" | "renew" | "end";
export type EngineerKind = "employee" | "freelancer" | "partner";

export const contractKindLabel: Record<ContractKind, string> = {
  quasi_mandate: "準委任(SES)",
  dispatch: "派遣",
  contract: "請負",
};
export const renewalLabel: Record<RenewalPlan, string> = { undecided: "未定", renew: "更新する", end: "終了する" };
export const engineerKindLabel: Record<EngineerKind, string> = {
  employee: "自社の社員",
  freelancer: "個人事業主",
  partner: "協力会社の人",
};

export const options = <T extends string>(labels: Record<T, string>) =>
  (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }));

/** 満了の何日前から「更新の判断が必要」として知らせるか。 */
export const REMINDER_DAYS = 60;

/** 日本時間の今日(YYYY-MM-DD)。 */
export function todayJst(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo" }).format(now);
}

/** `from` から `to` までの日数(YYYY-MM-DD どうし。同じ日なら 0)。 */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

export type Phase = "upcoming" | "active" | "ended";

export function phaseOf(c: { start_date: string; end_date: string | null }, today: string): Phase {
  if (c.start_date > today) return "upcoming";
  if (c.end_date !== null && c.end_date < today) return "ended";
  return "active";
}

export const phaseLabel: Record<Phase, string> = { upcoming: "開始前", active: "契約中", ended: "終了" };

/** 満了まであと何日か(期間の定めがない、または終了済みなら null)。 */
export function daysLeft(c: { start_date: string; end_date: string | null }, today: string): number | null {
  if (c.end_date === null || phaseOf(c, today) === "ended") return null;
  return daysBetween(today, c.end_date);
}

/** 更新の判断が必要か: 満了が近く、更新の方針がまだ「未定」。 */
export function needsDecision(c: { start_date: string; end_date: string | null; renewal_plan: RenewalPlan }, today: string): boolean {
  const left = daysLeft(c, today);
  return left !== null && left <= REMINDER_DAYS && c.renewal_plan === "undecided";
}

export const yen = (n: number) => `¥${n.toLocaleString("ja-JP")}`;

/** 精算幅の表示。例: 140〜180 時間 */
export function rangeLabel(lower: number | null, upper: number | null): string {
  if (lower === null && upper === null) return "—";
  return `${lower ?? ""}〜${upper ?? ""} 時間`;
}
