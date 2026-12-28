// 法人番号 Web-API の更新時刻に合わせたキャッシュの期限。
// 公式の目安: 登記完了日の 16 時、または翌稼働日の 11 時に更新される(処理状況で遅れることがある)。
// 土日は更新されない。祝日・年末年始(12/29〜1/3)の休みは暦を持たないので考えない(その日に取り直しても無害)。

/** 更新の目安(日本時間)に、遅れの余裕として 30 分足した時刻。 */
const REFRESH_SLOTS_JST = [
  { hour: 11, minute: 30 },
  { hour: 16, minute: 30 },
];

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** `now` より後で最初の、平日の 11:30 / 16:30(日本時間)。 */
export function nextRefreshTime(now: Date): Date {
  // 日本時間の壁時計を UTC のゲッターで読めるようにずらす
  const jst = new Date(now.getTime() + JST_OFFSET_MS);
  for (let day = 0; day <= 7; day++) {
    for (const slot of REFRESH_SLOTS_JST) {
      const candidate = new Date(
        Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate() + day, slot.hour, slot.minute),
      );
      const weekday = candidate.getUTCDay();
      if (weekday === 0 || weekday === 6) continue;
      if (candidate.getTime() > jst.getTime()) return new Date(candidate.getTime() - JST_OFFSET_MS);
    }
  }
  throw new Error("unreachable");
}

/** 次の更新までの秒数(最低 60 秒)。 */
export function secondsUntilNextRefresh(now = new Date()): number {
  return Math.max(60, Math.ceil((nextRefreshTime(now).getTime() - now.getTime()) / 1000));
}
