import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { mainUrl } from "@sehub/auth/urls";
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
  robots: { index: false },
  title: { default: "管理画面", template: "%s | 管理画面" },
  description: "会社の管理者向けの管理画面",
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
          <SiteHeader suffix="管理画面" nav={[{ label: "ホーム", href: mainUrl }]}
            actions={
              <a href={`${mainUrl}/account`} className="text-muted-foreground transition-colors hover:text-foreground">
                アカウント
              </a>
            }
          />
          {children}
          <SiteFooter copyright="sehub.jp" />
        </SitePreferences>
      </body>
    </html>
  );
}
