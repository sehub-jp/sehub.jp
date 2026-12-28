import { test } from "node:test";
import assert from "node:assert/strict";
import { nextRefreshTime, secondsUntilNextRefresh } from "./schedule.ts";

const jst = (s: string) => new Date(`${s}+09:00`);
const show = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Tokyo", dateStyle: "short", timeStyle: "short" }).format(d);

test("平日の朝は 11:30、昼は 16:30", () => {
  assert.equal(show(nextRefreshTime(jst("2026-12-23T09:00:00"))), "2026-12-23 11:30"); // 水
  assert.equal(show(nextRefreshTime(jst("2026-12-23T12:00:00"))), "2026-12-23 16:30");
});

test("16:30 を過ぎたら翌平日の 11:30", () => {
  assert.equal(show(nextRefreshTime(jst("2026-12-23T17:00:00"))), "2026-12-24 11:30");
});

test("金曜の夕方と週末は月曜の 11:30", () => {
  assert.equal(show(nextRefreshTime(jst("2026-12-25T17:00:00"))), "2026-12-28 11:30"); // 金
  assert.equal(show(nextRefreshTime(jst("2026-12-26T10:00:00"))), "2026-12-28 11:30"); // 土
  assert.equal(show(nextRefreshTime(jst("2026-12-27T23:59:00"))), "2026-12-28 11:30"); // 日
});

test("ちょうど更新時刻なら次の枠、日本時間で数える(UTC の日付をまたぐ場合)", () => {
  assert.equal(show(nextRefreshTime(jst("2026-12-23T11:30:00"))), "2026-12-23 16:30");
  // 日本時間 2026-12-24 00:30 は UTC では 12-23 15:30
  assert.equal(show(nextRefreshTime(new Date("2026-12-23T15:30:00Z"))), "2026-12-24 11:30");
});

test("秒数は正で、最低 60 秒", () => {
  assert.equal(secondsUntilNextRefresh(jst("2026-12-23T09:00:00")), 2.5 * 3600);
  assert.equal(secondsUntilNextRefresh(jst("2026-12-23T11:29:30")), 60);
});
