// 会社の種別・役割の型とラベル。ブラウザ側の部品からも読めるよう、サーバー専用のものは入れない。
export type CompanyKind = "individual" | "corporation";
export type CompanyRole = "owner" | "admin" | "member";

export const kindLabel: Record<CompanyKind, string> = { individual: "個人事業主", corporation: "法人" };
export const roleLabel: Record<CompanyRole, string> = { owner: "オーナー", admin: "管理者", member: "メンバー" };
