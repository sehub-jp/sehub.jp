import { SiteFooter } from "@sehub/ui/site-footer";
import { SiteHeader } from "@sehub/ui/site-header";

// ログインと二段階認証の画面。運営者だと確かめられる前なので、サイドバー(メニュー)は出さない。
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <SiteHeader suffix="運営管理" />
      {children}
      <SiteFooter copyright="sehub.jp" />
    </>
  );
}
