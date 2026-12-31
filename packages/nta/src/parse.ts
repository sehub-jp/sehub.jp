// 国税庁 Web-API の応答の解析。純粋関数のみ(他のファイルを import しない)。

export type Corporation = {
  corporateNumber: string;
  name: string;
  /** 法人種別コード(301 株式会社 など) */
  kind: string;
  prefecture: string;
  city: string;
  street: string;
  postCode: string;
  /** 登記記録の閉鎖等の年月日。空なら現存。 */
  closeDate: string | null;
  /** 閉鎖等の事由コード */
  closeCause: string | null;
  assignmentDate: string;
  furigana: string;
  /** 国外所在地(外国会社など)。国内の営業所の住所とは別。 */
  outsideAddress: string | null;
  /** 合併などで事業を承継した、存続する法人の法人番号 */
  successor: string | null;
};

export type InvoiceIssuer = {
  /** T + 13桁 */
  registrationNumber: string;
  name: string;
  /** "individual" 個人 / "corporation" 法人 */
  personKind: "individual" | "corporation" | "unknown";
  registrationDate: string;
  /** 取消年月日 / 失効年月日。どちらかがあれば現在は有効ではない。 */
  disposalDate: string | null;
  expireDate: string | null;
  address: string;
  /** 主たる屋号 / 通称・旧姓。個人が公表を申し出たときだけある。 */
  tradeName: string | null;
  popularName: string | null;
};

/** RFC4180 風の CSV(ダブルクォート囲み、"" でエスケープ、改行を含むフィールド可)。 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else quoted = false;
      } else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += c;
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => !(r.length === 1 && r[0] === ""));
}

const empty = (s: string | undefined) => (s && s.trim() !== "" ? s : null);

function rowToCorporation(r: string[]): Corporation {
  return {
    corporateNumber: r[1],
    name: r[6],
    kind: r[8],
    prefecture: r[9],
    city: r[10],
    street: r[11],
    postCode: r[15],
    closeDate: empty(r[18]),
    closeCause: empty(r[19]),
    assignmentDate: r[22],
    furigana: r[28] ?? "",
    outsideAddress: empty(r[16]),
    successor: empty(r[20]),
  };
}

/**
 * 法人番号 API(type=02: CSV/Unicode)の応答を解析する。
 * 1行目はヘッダー(最終更新日, 総件数, 分割番号, 分割数)、2行目以降がデータ。
 * 列の並びは概要編のリソース定義書による。履歴付きのときは最新履歴(24列目)=1 の行を採る。
 */
export function parseCorporationCsv(text: string): Corporation | null {
  const data = parseCorporationListCsv(text).items;
  if (data.length === 0) return null;
  return data[0];
}

export type CorporationList = {
  /** 条件に合致した総件数(分割されていれば全体の件数) */
  total: number;
  divideNumber: number;
  divideSize: number;
  items: Corporation[];
};

export type CorporationHistory = {
  /** 国税庁のデータの最終更新日(YYYY-MM-DD)。応答の先頭行にある。 */
  lastUpdate: string | null;
  entries: CorporationHistoryEntry[];
};

/** 法人番号の履歴の 1 行(ある時点の名称・所在地と、何が変わったか)。 */
export type CorporationHistoryEntry = {
  corporateNumber: string;
  /** 処理区分: 01 新規 / 11 名称変更 / 12 国内所在地変更 / 13 国外所在地変更 / 21 閉鎖 / 22 復活 / 71 吸収合併 / 72 吸収合併無効 / 81 商号抹消 */
  process: string;
  /** 訂正データか(誤りを直した行) */
  corrected: boolean;
  /** 変更年月日 */
  changeDate: string;
  /** 国税庁が更新した年月日 */
  updateDate: string;
  name: string;
  prefecture: string;
  city: string;
  street: string;
  postCode: string;
  closeDate: string | null;
  /** 閉鎖等の事由コード(01 清算の結了等 / 11 合併による解散等 / 21 登記官による閉鎖 / 31 その他) */
  closeCause: string | null;
  outsideAddress: string | null;
  /** 承継先の法人番号 */
  successor: string | null;
  /** 変更事由の詳細(合併の内容など) */
  changeCause: string | null;
  /** 現在の情報の行か */
  latest: boolean;
};

/**
 * 法人番号 API を history=1 で呼んだ応答を、新しい順の履歴にする。
 * 処理区分 99(削除)の行は中身が空なので除く。
 */
export function parseCorporationHistoryCsv(text: string): CorporationHistory {
  const all = parseCsv(text);
  const rows = all.slice(1).filter((r) => r.length >= 24 && r[2] !== "99");
  const entries = rows
    .map((r) => ({
      corporateNumber: r[1],
      process: r[2],
      corrected: r[3] === "1",
      updateDate: r[4],
      changeDate: r[5],
      name: r[6],
      prefecture: r[9],
      city: r[10],
      street: r[11],
      postCode: r[15],
      closeDate: empty(r[18]),
      closeCause: empty(r[19]),
      outsideAddress: empty(r[16]),
      successor: empty(r[20]),
      changeCause: empty(r[21]),
      latest: r[23] === "1",
    }))
    .sort((a, b) => b.changeDate.localeCompare(a.changeDate) || b.updateDate.localeCompare(a.updateDate));
  return { lastUpdate: all[0]?.[0] || null, entries };
}

/** 法人名検索などの複数行の応答を解析する。 */
export function parseCorporationListCsv(text: string): CorporationList {
  const rows = parseCsv(text);
  const head = rows[0] ?? [];
  const data = rows.slice(1).filter((r) => r.length >= 24);
  return {
    total: Number(head[1]) || 0,
    divideNumber: Number(head[2]) || 1,
    divideSize: Number(head[3]) || 1,
    items: data.map(rowToCorporation),
  };
}

type RawAnnouncement = Record<string, string | undefined>;

function toIssuer(a: RawAnnouncement): InvoiceIssuer {
  return {
    registrationNumber: a.registratedNumber ?? "",
    name: a.name ?? "",
    personKind: a.kind === "1" ? "individual" : a.kind === "2" ? "corporation" : "unknown",
    registrationDate: a.registrationDate ?? "",
    disposalDate: empty(a.disposalDate ?? ""),
    expireDate: empty(a.expireDate ?? ""),
    address: a.address || a.addressRequest || "",
    tradeName: empty(a.tradeName ?? ""),
    popularName: empty(a.popularName_previousName ?? ""),
  };
}

/** インボイス API(type=21: JSON)の応答に含まれる発行事業者すべて。該当なしは空配列。 */
export function parseInvoiceListJson(body: unknown): InvoiceIssuer[] {
  if (typeof body !== "object" || body === null) return [];
  const list = (body as { announcement?: unknown }).announcement;
  if (!Array.isArray(list)) return [];
  return (list as RawAnnouncement[]).map(toIssuer);
}

/** 1件だけ欲しいとき(履歴なしの問い合わせ前提)。該当なしは null。 */
export function parseInvoiceJson(body: unknown): InvoiceIssuer | null {
  const all = parseInvoiceListJson(body);
  return all.length === 0 ? null : all[all.length - 1];
}

/** 登録が現在も有効か(取消・失効がなく、登録日が today 以前)。today は YYYY-MM-DD。 */
export function isInvoiceActive(issuer: InvoiceIssuer, today: string): boolean {
  if (issuer.disposalDate && issuer.disposalDate <= today) return false;
  if (issuer.expireDate && issuer.expireDate <= today) return false;
  return issuer.registrationDate !== "" && issuer.registrationDate <= today;
}

export type InvoiceHistory = {
  /** 国税庁のデータの最終更新日(YYYY-MM-DD) */
  lastUpdate: string | null;
  entries: InvoiceHistoryEntry[];
};

/** インボイス登録の履歴の 1 行。 */
export type InvoiceHistoryEntry = {
  /** 登録番号(T + 13桁)。同じ履歴の中では変わらない。 */
  registrationNumber: string;
  /** 事業者処理区分: 01 新規 / 02 公表内容の変更 / 03 登録の失効 / 04 登録の取消 */
  process: string;
  corrected: boolean;
  /** その出来事の日付。失効は失効日、取消は取消日、それ以外は国税庁の更新日。 */
  date: string;
  registrationDate: string;
  disposalDate: string | null;
  expireDate: string | null;
  name: string;
  address: string;
  tradeName: string | null;
  popularName: string | null;
  latest: boolean;
};

/**
 * インボイス API を history=1 で呼んだ JSON(type=21)を、新しい順の履歴にする。
 * 処理区分 99(削除)の行は中身が空なので除く。
 */
export function parseInvoiceHistoryJson(body: unknown): InvoiceHistory {
  if (typeof body !== "object" || body === null) return { lastUpdate: null, entries: [] };
  const lastUpdate = empty((body as { lastUpdateDate?: string }).lastUpdateDate ?? "");
  const list = (body as { announcement?: unknown }).announcement;
  if (!Array.isArray(list)) return { lastUpdate, entries: [] };
  const entries = (list as RawAnnouncement[])
    .filter((a) => typeof a === "object" && a !== null && a.process !== "99")
    .map((a) => {
      const disposalDate = empty(a.disposalDate ?? "");
      const expireDate = empty(a.expireDate ?? "");
      const date =
        (a.process === "03" ? expireDate : a.process === "04" ? disposalDate : null) ?? a.updateDate ?? "";
      return {
        seq: Number(a.sequenceNumber) || 0,
        entry: {
          registrationNumber: a.registratedNumber ?? "",
          process: a.process ?? "",
          corrected: a.correct === "1",
          date,
          registrationDate: a.registrationDate ?? "",
          disposalDate,
          expireDate,
          name: a.name ?? "",
          address: a.address || a.addressRequest || "",
          tradeName: empty(a.tradeName ?? ""),
          popularName: empty(a.popularName_previousName ?? ""),
          latest: a.latest === "1",
        } satisfies InvoiceHistoryEntry,
      };
    })
    .sort((x, y) => y.entry.date.localeCompare(x.entry.date) || y.seq - x.seq)
    .map((x) => x.entry);
  return { lastUpdate, entries };
}
