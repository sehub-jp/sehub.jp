/** 管理画面の項目。ページを作るまでは、準備中の画面を出す。 */
export const sections = [
  { slug: "contracts", title: "契約", description: "契約の一覧と、更新の期限" },
  { slug: "timesheets", title: "稼働", description: "稼働時間の入力と承認" },
  { slug: "settlements", title: "精算", description: "精算幅にもとづく精算" },
  { slug: "invoices", title: "請求", description: "適格請求書の発行と入金の確認" },
  { slug: "members", title: "メンバー", description: "会社に所属する人と権限" },
] as const;
