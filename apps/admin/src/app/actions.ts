"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { COMPANY_COOKIE, getCompanyContext } from "@/lib/company";

/** 今見る会社を切り替える。所属している会社だけを選べる(cookie の値はあとでも所属の一覧と照らす)。 */
export async function switchCompany(companyId: string) {
  const ctx = await getCompanyContext();
  if (!ctx || !ctx.companies.some((c) => c.id === companyId)) return;
  (await cookies()).set(COMPANY_COOKIE, companyId, {
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 365,
  });
  revalidatePath("/", "layout");
}
