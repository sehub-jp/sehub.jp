import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { adminUrl } from "@sehub/auth/urls";
import { SiteFooter } from "@sehub/ui/site-footer";
import { SiteHeader } from "@sehub/ui/site-header";
import { SitePreferences } from "@sehub/ui/site-preferences";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "SeHub.JP", template: "%s | SeHub.JP" },
  description: "技術者と IT 派遣・SES 会社のための業務プラットフォーム",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
      // 保存されたテーマが、最初の描画の前に <html> へ付くため。
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        <SitePreferences>
          <SiteHeader nav={[
              { label: "管理画面", href: adminUrl },
              { label: "ログイン", href: "/login" },
            ]} />
          {children}
          <SiteFooter copyright="sehub.jp" />
        </SitePreferences>
      </body>
    </html>
  );
}
