import { test } from "node:test";
import assert from "node:assert/strict";
import {
  invoiceMatchesCorporateNumber,
  invoiceNumberOfCorporation,
  isValidCorporateNumber,
  isValidInvoiceNumberFormat,
  normalizeNumber,
} from "./number.ts";

test("国税庁の法人番号は正しい", () => {
  assert.equal(isValidCorporateNumber("7000012050002"), true);
  assert.equal(isValidCorporateNumber("1180301018771"), true); // トヨタ自動車
});

test("検査用数字が違えば不正", () => {
  assert.equal(isValidCorporateNumber("8000012050002"), false);
  assert.equal(isValidCorporateNumber("7000012050003"), false);
});

test("桁数・文字・先頭0は不正", () => {
  for (const s of ["", "700001205000", "70000120500022", "700001205000a", "0000012050002"]) {
    assert.equal(isValidCorporateNumber(s), false, s);
  }
});

test("全角・空白・ハイフンを許す", () => {
  assert.equal(normalizeNumber(" ７０００-０１２０５-０００２ "), "7000012050002");
  assert.equal(isValidCorporateNumber("７００００１２０５０００２"), true);
  assert.equal(normalizeNumber("t-1180301018771"), "T1180301018771");
});

test("インボイス番号の形式と法人番号との対応", () => {
  assert.equal(isValidInvoiceNumberFormat("T1180301018771"), true);
  assert.equal(isValidInvoiceNumberFormat("1180301018771"), false);
  assert.equal(isValidInvoiceNumberFormat("T118030101877"), false);
  assert.equal(invoiceNumberOfCorporation("1180301018771"), "T1180301018771");
  assert.equal(invoiceMatchesCorporateNumber("T1180301018771", "1180301018771"), true);
  assert.equal(invoiceMatchesCorporateNumber("T1234567890123", "1180301018771"), false);
});
