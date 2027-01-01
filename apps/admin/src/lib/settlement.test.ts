import { test } from "node:test";
import assert from "node:assert/strict";
import { trialSettlement, type Terms } from "./settlement.ts";
import { defaultDueDate, isMonth, jpDate, monthEnd, monthLabel, overlapsMonth, shiftMonth } from "./month.ts";

const terms = (extra: Partial<Terms> = {}): Terms => ({
  unit_price: 700000,
  settlement_lower: 140,
  settlement_upper: 180,
  excess_rate: null,
  deduction_rate: null,
  ...extra,
});

test("精算幅の中なら、加減なし", () => {
  assert.deepEqual(trialSettlement(160, terms()), { kind: "within", total: 700000 });
  assert.deepEqual(trialSettlement(140, terms()), { kind: "within", total: 700000 });
  assert.deepEqual(trialSettlement(180, terms()), { kind: "within", total: 700000 });
});

test("超過: 超えた時間 × (単価 ÷ 上限)の円未満切り捨て", () => {
  // 700000 / 180 = 3888.88… → 3888 円。10 時間で 38,880 円。
  assert.deepEqual(trialSettlement(190, terms()), { kind: "excess", hours: 10, rate: 3888, adjustment: 38880, total: 738880 });
});

test("控除: 足りない時間 × (単価 ÷ 下限)", () => {
  // 700000 / 140 = 5000 円。10 時間で 50,000 円を引く。
  assert.deepEqual(trialSettlement(130, terms()), { kind: "deficit", hours: 10, rate: 5000, adjustment: -50000, total: 650000 });
});

test("超過・控除単価を決めていれば、それを使う。小数の時間も扱える", () => {
  const t = terms({ excess_rate: 4000, deduction_rate: 6000 });
  assert.deepEqual(trialSettlement(185.5, t), { kind: "excess", hours: 5.5, rate: 4000, adjustment: 22000, total: 722000 });
  assert.deepEqual(trialSettlement(139.5, t), { kind: "deficit", hours: 0.5, rate: 6000, adjustment: -3000, total: 697000 });
});

test("加減の金額は円未満切り捨て", () => {
  // 0.1 時間 × 3888 円 = 388.8 円 → 388 円
  assert.equal(trialSettlement(180.1, terms()).kind === "excess" && (trialSettlement(180.1, terms()) as { adjustment: number }).adjustment, 388);
});

test("精算幅が片方だけ/なしのとき", () => {
  assert.deepEqual(trialSettlement(200, terms({ settlement_upper: null })), { kind: "within", total: 700000 });
  assert.deepEqual(trialSettlement(100, terms({ settlement_lower: null })), { kind: "within", total: 700000 });
  assert.deepEqual(trialSettlement(200, terms({ settlement_lower: null, settlement_upper: null })), { kind: "within", total: 700000 });
});

test("月の計算", () => {
  assert.ok(isMonth("2026-12") && !isMonth("2026-13") && !isMonth("2026-1") && !isMonth(undefined));
  assert.equal(monthEnd("2026-02"), "2026-02-28");
  assert.equal(monthEnd("2028-02"), "2028-02-29");
  assert.equal(shiftMonth("2026-12", 1), "2027-01");
  assert.equal(shiftMonth("2026-01", -1), "2025-12");
  assert.equal(monthLabel("2026-05"), "2026年5月");
});

test("契約の期間と月が重なるか", () => {
  const c = { start_date: "2026-04-15", end_date: "2026-06-10" };
  assert.ok(overlapsMonth(c, "2026-04") && overlapsMonth(c, "2026-05") && overlapsMonth(c, "2026-06"));
  assert.ok(!overlapsMonth(c, "2026-03") && !overlapsMonth(c, "2026-07"));
  assert.ok(overlapsMonth({ start_date: "2026-04-15", end_date: null }, "2030-01"));
});

test("支払期限の既定と日付の表示", () => {
  assert.equal(defaultDueDate("2026-05", "end_of_next_month"), "2026-06-30");
  assert.equal(defaultDueDate("2026-05", "end_of_month_after_next"), "2026-07-31");
  assert.equal(defaultDueDate("2026-12", "end_of_next_month"), "2027-01-31");
  assert.equal(defaultDueDate("2027-01", "end_of_next_month"), "2027-02-28");
  assert.equal(jpDate("2026-06-05"), "2026年6月5日");
});
