import { test } from "node:test";
import assert from "node:assert/strict";
import { lookupCorporation, lookupCorporationHistory, lookupInvoiceIssuer } from "./lookup.ts";

const fakeFetch =
  (status: number, body: string, seen?: string[]): typeof fetch =>
  async (url) => {
    seen?.push(String(url));
    return new Response(body, { status });
  };

test("形式が不正ならネットワークに出ない", async () => {
  const seen: string[] = [];
  const r = await lookupCorporation("7000012050003", { appId: "x", fetch: fakeFetch(200, "", seen) });
  assert.equal(r.status, "invalid_format");
  assert.equal(seen.length, 0);
});

test("ID 未設定", async () => {
  const saved = process.env.NTA_APP_ID;
  delete process.env.NTA_APP_ID;
  const r = await lookupInvoiceIssuer("T1180301018771", { fetch: fakeFetch(200, "{}") });
  if (saved !== undefined) process.env.NTA_APP_ID = saved;
  assert.deepEqual(r, { status: "error", reason: "no_app_id" });
});

test("HTTP ステータスをエラーに対応付ける", async () => {
  const f = (s: number) => lookupInvoiceIssuer("T1180301018771", { appId: "x", fetch: fakeFetch(s, "") });
  assert.deepEqual(await f(403), { status: "error", reason: "rate_limited" });
  assert.deepEqual(await f(404), { status: "error", reason: "unauthorized" });
  assert.deepEqual(await f(500), { status: "error", reason: "unavailable" });
});

test("通信失敗・不正な JSON", async () => {
  const boom: typeof fetch = async () => {
    throw new Error("down");
  };
  assert.deepEqual(await lookupInvoiceIssuer("T1180301018771", { appId: "x", fetch: boom }), {
    status: "error",
    reason: "unavailable",
  });
  assert.deepEqual(await lookupInvoiceIssuer("T1180301018771", { appId: "x", fetch: fakeFetch(200, "<html>") }), {
    status: "error",
    reason: "bad_response",
  });
});

test("未登録は not_found、別番号の応答は bad_response", async () => {
  const none = JSON.stringify({ announcement: [] });
  assert.deepEqual(await lookupInvoiceIssuer("T7000012050002", { appId: "x", fetch: fakeFetch(200, none) }), {
    status: "not_found",
  });
  const other = JSON.stringify({ announcement: [{ registratedNumber: "T9999999999999", latest: "1" }] });
  const r = await lookupInvoiceIssuer("T1180301018771", { appId: "x", fetch: fakeFetch(200, other) });
  assert.deepEqual(r, { status: "error", reason: "bad_response" });
});

test("履歴: history=1 で問い合わせ、形式が不正なら出ない", async () => {
  const seen: string[] = [];
  const csv =
    "2026-12-28,1,1,1\n" +
    '1,1180301018771,01,0,2018-04-23,2015-10-05,"トヨタ自動車株式会社",,301,"愛知県","豊田市","トヨタ町１番地",,23,211,4710826,,,,,,,2015-10-05,1,,,,,"トヨタジドウシャ",0\n';
  const ok = await lookupCorporationHistory("1180301018771", { appId: "x", fetch: fakeFetch(200, csv, seen) });
  assert.equal(ok.status, "found");
  assert.match(seen[0], /history=1/);
  const bad = await lookupCorporationHistory("1180301018772", { appId: "x", fetch: fakeFetch(200, csv, seen) });
  assert.equal(bad.status, "invalid_format");
  assert.equal(seen.length, 1);
  const none = await lookupCorporationHistory("1180301018771", { appId: "x", fetch: fakeFetch(200, "2026-12-28,0,1,1\n") });
  assert.equal(none.status, "not_found");
});
