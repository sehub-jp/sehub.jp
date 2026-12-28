import { test } from "node:test";
import assert from "node:assert/strict";
import { lookupCorporation, lookupInvoiceIssuer } from "./lookup.ts";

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
