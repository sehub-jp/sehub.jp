import type { Metadata } from "next";
import { companies } from "@/components/companies";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";

export const metadata: Metadata = {
  title: "参加企業",
  description: "SeHub.JP に参加している企業の一覧です。",
  alternates: { canonical: "/companies" },
};

export default function CompaniesPage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">参加企業</h1>
        <p className="mt-3 text-muted-foreground">SeHub.JP に参加している企業の一覧です。</p>

        {companies.length === 0 ? (
          <p className="mt-12 border border-border p-8 text-center text-sm text-muted-foreground">
            現在、掲載準備中です。
          </p>
        ) : (
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((company) => (
              <li key={company.slug} className="border border-border">
                <a
                  href={company.url}
                  target="_blank"
                  rel="noreferrer"
                  className="block h-full p-6 transition-colors hover:bg-muted"
                >
                  <h2 className="font-semibold">{company.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{company.description}</p>
                  {company.location && (
                    <p className="mt-4 text-xs text-muted-foreground">{company.location}</p>
                  )}
                </a>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  );
}
