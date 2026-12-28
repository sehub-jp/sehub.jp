import { test } from "node:test";
import assert from "node:assert/strict";
import { isInvoiceActive, parseCorporationCsv, parseCsv, parseInvoiceJson } from "./parse.ts";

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
