import { test } from "node:test";
import assert from "node:assert/strict";
import { searchCompanies } from "./search.ts";

const row = (num: string, name: string, close = "") =>
  `1,${num},01,1,2020-01-01,2015-10-05,"${name}",,301,"東京都","千代田区","丸の内1-1",,13,101,1000005,,,${close},,,,2015-10-05,1,,,,,"",0`;

function router(opts: { corp: string; invoice?: object; corpStatus?: number; invStatus?: number }): typeof fetch {
  return async (url) => {
    const u = String(url);
    if (u.includes("api.houjin-bangou")) return new Response(opts.corp, { status: opts.corpStatus ?? 200 });
    return new Response(JSON.stringify(opts.invoice ?? { announcement: [] }), { status: opts.invStatus ?? 200 });
  };
}

const issuer = (number: string, extra: Record<string, string> = {}) => ({
  registratedNumber: number,
  latest: "1",
  kind: "2",
  registrationDate: "2023-10-01",
  disposalDate: "",
  expireDate: "",
  name: "x",
  ...extra,
});

test("名称検索: 登録・失効・未登録・閉鎖を区別する", async () => {
  const corp =
    "2026-12-28,4,1,1\n" +
    [row("1180301018771", "A"), row("7000012050002", "B"), row("2000012010019", "C"), row("3000012010018", "D", "2020-05-01")].join("\n") +
    "\n";
  const invoice = {
    announcement: [issuer("T1180301018771"), issuer("T2000012010019", { expireDate: "2025-03-31" })],
  };
  const r = await searchCompanies("テスト", { appId: "x", today: "2026-12-29", fetch: router({ corp, invoice }) });
  assert.equal(r.status, "found");
  if (r.status !== "found") return;
  assert.equal(r.data.by, "name");
  if (r.data.by !== "name") return;
  assert.equal(r.data.total, 4);
  assert.deepEqual(r.data.items.map((i) => i.invoice.status), ["registered", "none", "inactive", "none"]);
});

test("件数が多すぎる(180)は too_many", async () => {
  const r = await searchCompanies("株", { appId: "x", fetch: router({ corp: "180,検索結果件数が多いため", corpStatus: 400 }) });
  assert.deepEqual(r, { status: "error", reason: "too_many" });
});

test("インボイス照会が失敗したら unknown(未登録とは区別)", async () => {
  const corp = "2026-12-28,1,1,1\n" + row("1180301018771", "A") + "\n";
  const r = await searchCompanies("A", { appId: "x", fetch: router({ corp, invStatus: 500 }) });
  assert.equal(r.status === "found" && r.data.by !== "invoice" && r.data.items[0].invoice.status, "unknown");
});

test("13桁は法人番号として検索。検査用数字が違えば invalid_format", async () => {
  const corp = "2026-12-28,1,1,1\n" + row("7000012050002", "国税庁") + "\n";
  const ok = await searchCompanies("7000-0120-50002", { appId: "x", fetch: router({ corp }) });
  assert.equal(ok.status === "found" && ok.data.by, "number");
  assert.deepEqual(await searchCompanies("7000012050003", { appId: "x", fetch: router({ corp }) }), { status: "invalid_format" });
});

test("組織名称だけの検索(103)は invalid_format", async () => {
  const r = await searchCompanies("株", { appId: "x", fetch: router({ corp: "103,商号又は名称に…", corpStatus: 400 }) });
  assert.deepEqual(r, { status: "invalid_format" });
});

const routeByHost =
  (h: { corp: (u: string) => Response; inv: (u: string) => Response }): typeof fetch =>
  async (url) => (String(url).includes("api.houjin-bangou") ? h.corp(String(url)) : h.inv(String(url)));

test("法人の T 番号は法人番号の検索と同じ結果(インボイス標識つき)", async () => {
  const corp = "2026-12-28,1,1,1\n" + row("7000012050002", "国税庁") + "\n";
  const invoice = { announcement: [issuer("T7000012050002")] };
  const r = await searchCompanies("t7000012050002", {
    appId: "x",
    today: "2026-12-29",
    fetch: routeByHost({
      corp: () => new Response(corp),
      inv: () => new Response(JSON.stringify(invoice)),
    }),
  });
  assert.equal(r.status, "found");
  if (r.status !== "found" || r.data.by !== "number") return assert.fail("by=number のはず");
  assert.equal(r.data.items[0].corporation.name, "国税庁");
  assert.equal(r.data.items[0].invoice.status, "registered");
});

test("法人番号にならない T 番号(個人事業主)は、インボイスの公表情報だけ返す", async () => {
  // 検査用数字が合わない番号: 法人番号 API は呼ばない
  const calls: string[] = [];
  const invoice = {
    announcement: [issuer("T1234567890123", { kind: "1", name: "国税太郎", tradeName: "公表店", popularName_previousName: "" })],
  };
  const r = await searchCompanies("T1234567890123", {
    appId: "x",
    today: "2026-12-29",
    fetch: routeByHost({
      corp: (u) => (calls.push(u), new Response("")),
      inv: () => new Response(JSON.stringify(invoice)),
    }),
  });
  assert.equal(r.status, "found");
  if (r.status !== "found" || r.data.by !== "invoice") return assert.fail("by=invoice のはず");
  assert.equal(r.data.issuer.name, "国税太郎");
  assert.equal(r.data.issuer.personKind, "individual");
  assert.equal(r.data.issuer.tradeName, "公表店");
  assert.equal(r.data.issuer.popularName, null);
  assert.equal(r.data.active, true);
  assert.equal(calls.length, 0);
});

test("検査用数字がたまたま合う個人の T 番号も、法人番号で見つからなければインボイスにフォールバック", async () => {
  const invoice = { announcement: [issuer("T7000012050002", { kind: "1" })] };
  const r = await searchCompanies("T7000012050002", {
    appId: "x",
    fetch: routeByHost({
      corp: () => new Response("2026-12-28,0,1,1\n"), // 該当なし
      inv: () => new Response(JSON.stringify(invoice)),
    }),
  });
  assert.equal(r.status === "found" && r.data.by, "invoice");
});

test("未登録の T 番号は not_found、形式不正は名称検索に回る", async () => {
  const none = routeByHost({ corp: () => new Response("2026-12-28,0,1,1\n"), inv: () => new Response(JSON.stringify({ announcement: [] })) });
  assert.deepEqual(await searchCompanies("T1234567890123", { appId: "x", fetch: none }), { status: "not_found" });
  const r = await searchCompanies("T12345", { appId: "x", fetch: none });
  assert.deepEqual(r, { status: "not_found" }); // 名称として検索した結果
});

test("名称検索: excludeClosed で close=0 を付け、閉鎖の行は除く", async () => {
  const corp = "2026-12-28,3,1,1\n" + [row("1180301018771", "A"), row("3000012010018", "D", "2020-05-01"), row("7000012050002", "B")].join("\n") + "\n";
  let corpUrl = "";
  const f: typeof fetch = async (url) => {
    const u = String(url);
    if (u.includes("api.houjin-bangou")) {
      corpUrl = u;
      return new Response(corp);
    }
    return new Response(JSON.stringify({ announcement: [] }));
  };
  const r = await searchCompanies("テスト", { appId: "x", today: "2026-12-29", fetch: f, excludeClosed: true });
  assert.ok(new URL(corpUrl).searchParams.get("close") === "0");
  assert.equal(r.status, "found");
  if (r.status !== "found" || r.data.by !== "name") return;
  assert.deepEqual(r.data.items.map((i) => i.corporation.corporateNumber), ["1180301018771", "7000012050002"]);
  assert.equal(r.data.available, 2);
});

test("名称検索: offset と limit でページを切る", async () => {
  const rows = Array.from({ length: 5 }, (_, i) => row(`118030101877${i}`, `社${i}`));
  const corp = "2026-12-28,5,1,1\n" + rows.join("\n") + "\n";
  const f: typeof fetch = async (url) =>
    String(url).includes("api.houjin-bangou") ? new Response(corp) : new Response(JSON.stringify({ announcement: [] }));
  const r = await searchCompanies("テスト", { appId: "x", today: "2026-12-29", fetch: f, limit: 2, offset: 2 });
  assert.equal(r.status, "found");
  if (r.status !== "found" || r.data.by !== "name") return;
  assert.deepEqual(r.data.items.map((i) => i.corporation.name), ["社2", "社3"]);
  assert.equal(r.data.total, 5);
  assert.equal(r.data.available, 5);
});

test("法人番号で検索した法人が閉鎖されていて excludeClosed なら not_found", async () => {
  const corp = "2026-12-28,1,1,1\n" + row("1180301018771", "A", "2020-05-01") + "\n";
  const f: typeof fetch = async (url) =>
    String(url).includes("api.houjin-bangou") ? new Response(corp) : new Response(JSON.stringify({ announcement: [] }));
  const r = await searchCompanies("1180301018771", { appId: "x", today: "2026-12-29", fetch: f, excludeClosed: true });
  assert.equal(r.status, "not_found");
});
