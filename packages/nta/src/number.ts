// 法人番号・インボイス登録番号の形式チェック。ネットワークには出ない(ブラウザでも動く)。
// ここは他のファイルを import しない(node の --test でそのまま読めるようにするため)。

/** 全角→半角にし、空白とハイフンを除く。 */
export function normalizeNumber(input: string): string {
  return input.normalize("NFKC").replace(/[\s\-‐‑–—ー]/g, "").toUpperCase();
}

/**
 * 法人番号(13桁)のチェックデジット検査。
 * 先頭1桁が検査用数字で、下12桁に対して
 *   9 - (Σ 下12桁の右から n 番目 × (n が奇数なら 1、偶数なら 2)) mod 9
 * が一致すれば正しい。
 */
export function isValidCorporateNumber(input: string): boolean {
  const n = normalizeNumber(input);
  if (!/^[1-9]\d{12}$/.test(n)) return false;
  const base = n.slice(1);
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = Number(base[11 - i]); // 右から (i+1) 番目
    sum += digit * (i % 2 === 0 ? 1 : 2);
  }
  return Number(n[0]) === 9 - (sum % 9);
}

/** "T" + 13桁。形式のみ(登録の有無は API で調べる)。 */
export function isValidInvoiceNumberFormat(input: string): boolean {
  return /^T\d{13}$/.test(normalizeNumber(input));
}

/** 法人のインボイス登録番号は "T" + 法人番号。 */
export function invoiceNumberOfCorporation(corporateNumber: string): string {
  return `T${normalizeNumber(corporateNumber)}`;
}

/** インボイス番号が法人番号と対応しているか(個人事業主の番号は対応しない)。 */
export function invoiceMatchesCorporateNumber(
  invoiceNumber: string,
  corporateNumber: string,
): boolean {
  return normalizeNumber(invoiceNumber) === invoiceNumberOfCorporation(corporateNumber);
}
