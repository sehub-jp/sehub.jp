// 精算幅にもとづく試算。保存はしない(金額を確定させる精算・請求は、あとで作る)。
// 純粋な関数だけ(他のファイルを import しない)。node の --test でそのまま読めるようにするため。

export type Terms = {
  unit_price: number;
  settlement_lower: number | null;
  settlement_upper: number | null;
  excess_rate: number | null;
  deduction_rate: number | null;
};

export type Settlement =
  /** 精算幅の中(加減なし)。精算幅が決まっていないときも、加減なし。 */
  | { kind: "within"; total: number }
  /** 上限を超えた時間の分を足す。 */
  | { kind: "excess"; hours: number; rate: number; adjustment: number; total: number }
  /** 下限に足りない時間の分を引く。 */
  | { kind: "deficit"; hours: number; rate: number; adjustment: number; total: number };

const tenths = (n: number) => Math.round(n * 10);

/**
 * 月額単価と精算幅から、その月の請求額(税抜)の試算を出す。
 *  - 上限を超えた時間 × 超過単価 を足す。下限に足りない時間 × 控除単価 を引く。
 *  - 超過(控除)単価が空なら、月額単価 ÷ 上限(下限)の、円未満切り捨て。
 *  - 加減の金額は、円未満切り捨て。月の途中の開始・終了の日割りは、ここでは見ない。
 */
export function trialSettlement(hours: number, t: Terms): Settlement {
  const h = tenths(hours);
  if (t.settlement_upper !== null && h > tenths(t.settlement_upper)) {
    const rate = t.excess_rate ?? (t.settlement_upper > 0 ? Math.floor(t.unit_price / t.settlement_upper) : 0);
    const diff = h - tenths(t.settlement_upper);
    const adjustment = Math.floor((diff * rate) / 10);
    return { kind: "excess", hours: diff / 10, rate, adjustment, total: t.unit_price + adjustment };
  }
  if (t.settlement_lower !== null && h < tenths(t.settlement_lower)) {
    const rate = t.deduction_rate ?? (t.settlement_lower > 0 ? Math.floor(t.unit_price / t.settlement_lower) : 0);
    const diff = tenths(t.settlement_lower) - h;
    const adjustment = -Math.floor((diff * rate) / 10);
    return { kind: "deficit", hours: diff / 10, rate, adjustment, total: t.unit_price + adjustment };
  }
  return { kind: "within", total: t.unit_price };
}
