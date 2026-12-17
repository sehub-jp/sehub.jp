export type Company = {
  /** 一意な識別子(URL やキーに使う)。 */
  slug: string;
  name: string;
  /** 事業内容の短い説明。 */
  description: string;
  /** 企業サイトの URL。 */
  url: string;
  /** 所在地など(任意)。 */
  location?: string;
};

/** 入居している企業の一覧。追加するときはここに 1 件足す。 */
export const companies: Company[] = [];
