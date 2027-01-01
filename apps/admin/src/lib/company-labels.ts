// 会社の種別・役割の型とラベル。ブラウザ側の部品からも読めるよう、サーバー専用のものは入れない。
export type CompanyKind = "individual" | "corporation";
export type CompanyRole = "owner" | "admin" | "member";

export const kindLabel: Record<CompanyKind, string> = { individual: "個人事業主", corporation: "法人" };
export const roleLabel: Record<CompanyRole, string> = { owner: "オーナー", admin: "管理者", member: "メンバー" };

/** 支払期限の既定の決め方。対象月から数える。 */
export type PaymentTerms = "end_of_next_month" | "end_of_month_after_next";
export const paymentTermsLabel: Record<PaymentTerms, string> = {
  end_of_next_month: "翌月末払い",
  end_of_month_after_next: "翌々月末払い",
};
