import { test } from "node:test";
import assert from "node:assert/strict";
import { isInvoiceActive, parseCorporationCsv, parseCorporationHistoryCsv, parseInvoiceHistoryJson, parseCsv, parseInvoiceJson } from "./parse.ts";

const header = "2017-05-10,1,1,1\n";
const row =
  '1,8040001999013,11,0,2017-05-09,2017-05-09,"株式会社商号変更後",,301,"千葉県","千葉市中央区","蘇我５丁目９番１号",,12,101,2600822,,,,,,,2015-10-05,1,,,,,"カブシキガイシャ",0\n';

test("CSV: 引用符・改行・空欄", () => {
  assert.deepEqual(parseCsv('a,"b,""c""",\n"x\ny",2\n'), [
    ["a", 'b,"c"', ""],
    ["x\ny", "2"],
  ]);
});

test("法人番号 API の CSV を解析する", () => {
  const c = parseCorporationCsv(header + row);
  assert.equal(c?.corporateNumber, "8040001999013");
  assert.equal(c?.name, "株式会社商号変更後");
  assert.equal(c?.kind, "301");
  assert.equal(c?.prefecture, "千葉県");
  assert.equal(c?.closeDate, null);
  assert.equal(c?.assignmentDate, "2015-10-05");
});

test("該当なし(ヘッダーのみ)は null", () => {
  assert.equal(parseCorporationCsv("2017-05-10,0,1,1\n"), null);
});

const issuer = (over: Record<string, string> = {}) => ({
  announcement: [
    {
      registratedNumber: "T1180301018771",
      latest: "1",
      kind: "2",
      registrationDate: "2023-10-01",
      disposalDate: "",
      expireDate: "",
      address: "愛知県豊田市トヨタ町１番地",
      name: "トヨタ自動車株式会社",
      ...over,
    },
  ],
});

test("インボイス JSON を解析する", () => {
  const i = parseInvoiceJson(issuer());
  assert.equal(i?.name, "トヨタ自動車株式会社");
  assert.equal(i?.personKind, "corporation");
  assert.equal(i?.expireDate, null);
});

test("未登録(announcement が空)は null", () => {
  assert.equal(parseInvoiceJson({ count: "0", announcement: [] }), null);
  assert.equal(parseInvoiceJson(null), null);
});

test("有効性の判定", () => {
  const ok = parseInvoiceJson(issuer())!;
  assert.equal(isInvoiceActive(ok, "2026-12-29"), true);
  assert.equal(isInvoiceActive(ok, "2023-09-30"), false); // 登録前
  assert.equal(isInvoiceActive(parseInvoiceJson(issuer({ expireDate: "2025-03-31" }))!, "2026-12-29"), false);
  assert.equal(isInvoiceActive(parseInvoiceJson(issuer({ disposalDate: "2025-03-31" }))!, "2026-12-29"), false);
});

test("履歴: 新しい順に並べ、削除(99)は除く", () => {
  const csv =
    "2026-12-28,4,1,1\n" +
    '1,1180301018771,01,1,2018-04-23,2015-10-05,"トヨタ自動車株式会社",,301,"愛知県","豊田市","トヨタ町１番地",,23,211,4710826,,,,,,,2015-10-05,0,,,,,"トヨタジドウシャ",0\n' +
    '3,1180301018771,71,0,2019-04-23,2019-04-10,"トヨタ自動車株式会社",,301,"愛知県","豊田市","トヨタ町１番地",,23,211,4710826,,,,,,"平成３１年４月１日合併",2015-10-05,1,,,,,"トヨタジドウシャ",0\n' +
    "4,1180301018771,99,,2020-01-01\n";
  const { lastUpdate, entries: h } = parseCorporationHistoryCsv(csv);
  assert.equal(lastUpdate, "2026-12-28");
  assert.equal(h.length, 2);
  assert.equal(h[0].process, "71");
  assert.equal(h[0].latest, true);
  assert.equal(h[0].changeCause, "平成３１年４月１日合併");
  assert.equal(h[0].corporateNumber, "1180301018771");
  assert.equal(h[1].process, "01");
  assert.equal(h[1].corrected, true);
  assert.equal(h[1].changeCause, null);
});

test("インボイス履歴: 出来事の日付で新しい順、削除(99)は除く", () => {
  const body = {
    lastUpdateDate: "2026-12-25",
    announcement: [
      { sequenceNumber: "1", registratedNumber: "T8040001999011", process: "01", correct: "0", latest: "0", registrationDate: "2023-10-01", updateDate: "2021-11-01", disposalDate: "", expireDate: "", name: "株式会社A", address: "北海道札幌市" },
      { sequenceNumber: "2", registratedNumber: "T8040001999011", process: "02", correct: "0", latest: "0", registrationDate: "2023-10-01", updateDate: "2023-05-01", disposalDate: "", expireDate: "", name: "株式会社B", address: "北海道札幌市" },
      { sequenceNumber: "3", registratedNumber: "T8040001999011", process: "03", correct: "0", latest: "1", registrationDate: "2023-10-01", updateDate: "2024-10-20", disposalDate: "", expireDate: "2024-11-01", name: "株式会社B", address: "北海道札幌市" },
      { sequenceNumber: "4", registratedNumber: "T8040001999011", process: "99", updateDate: "2025-01-01" },
    ],
  };
  const { lastUpdate, entries: h } = parseInvoiceHistoryJson(body);
  assert.equal(lastUpdate, "2026-12-25");
  assert.deepEqual(h.map((e) => e.process), ["03", "02", "01"]);
  assert.equal(h[0].date, "2024-11-01"); // 失効日
  assert.equal(h[0].registrationNumber, "T8040001999011");
  assert.equal(h[0].latest, true);
  assert.equal(h[1].date, "2023-05-01");
  assert.equal(h[2].registrationDate, "2023-10-01");
  assert.deepEqual(parseInvoiceHistoryJson({ announcement: [] }).entries, []);
  assert.deepEqual(parseInvoiceHistoryJson(null), { lastUpdate: null, entries: [] });
});

test("外国会社: 国外所在地と承継先・閉鎖事由を読む", () => {
  const head = "2026-12-28,1,1,1\n";
  const foreign =
    '1,8700150033770,01,0,2020-02-04,2020-02-04,"アイズネットワークインコーポレーテッド",,401,"北海道","札幌市","末広東二条１１丁目５番２号",,01,100,0718122,"アメリカ合衆国ハワイ州ホノルル市",,2021-03-01,31,5700150000011,"合併",2020-02-04,1,,,,,"",0\n';
  const c = parseCorporationCsv(head + foreign);
  assert.equal(c?.outsideAddress, "アメリカ合衆国ハワイ州ホノルル市");
  assert.equal(c?.successor, "5700150000011");
  assert.equal(c?.closeCause, "31");
  const { entries } = parseCorporationHistoryCsv(head + foreign);
  assert.equal(entries[0].outsideAddress, "アメリカ合衆国ハワイ州ホノルル市");
  assert.equal(entries[0].successor, "5700150000011");
  assert.equal(entries[0].closeCause, "31");
  // 国外所在地などが空なら null
  assert.equal(parseCorporationCsv(head + row)?.outsideAddress, null);
});
