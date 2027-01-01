"use client";

import { Building2Icon, HandshakeIcon, UserCogIcon, BriefcaseIcon, ClockIcon, HomeIcon, ReceiptIcon, UsersIcon, WalletIcon, ExternalLinkIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { mainUrl } from "@sehub/auth/urls";
import { AppShell } from "@sehub/ui/app-shell";

const items = [
  { label: "ホーム", href: "/", icon: <HomeIcon aria-hidden="true" /> },
  { label: "会社", href: "/company", icon: <Building2Icon aria-hidden="true" /> },
  { label: "メンバー", href: "/members", icon: <UsersIcon aria-hidden="true" /> },
  { label: "契約", href: "/contracts", icon: <BriefcaseIcon aria-hidden="true" /> },
  { label: "取引先", href: "/clients", icon: <HandshakeIcon aria-hidden="true" /> },
  { label: "技術者", href: "/engineers", icon: <UserCogIcon aria-hidden="true" /> },
  { label: "稼働", href: "/timesheets", icon: <ClockIcon aria-hidden="true" /> },
  { label: "精算", href: "/settlements", icon: <WalletIcon aria-hidden="true" /> },
  { label: "請求", href: "/invoices", icon: <ReceiptIcon aria-hidden="true" /> },
];

const secondary = [
  { label: "アカウント", href: `${mainUrl}/account`, icon: <UserIcon aria-hidden="true" /> },
  { label: "SeHub.JP へ", href: mainUrl, icon: <ExternalLinkIcon aria-hidden="true" /> },
];

export function Shell({ context, children }: { context: ReactNode; children: ReactNode }) {
  // usePathname() は、リクエストごとに決まる(事前に描けない)ルートでは Suspense の中に置く必要がある。
  // 待つあいだは、現在地の強調なしで枠(サイドバー)を出す。
  return (
    <Suspense
      fallback={
        <AppShell pathname="" linkComponent={Link} title="管理画面" items={items} secondary={secondary} context={context}>
          {children}
        </AppShell>
      }
    >
      <PathShell context={context}>{children}</PathShell>
    </Suspense>
  );
}

function PathShell({ context, children }: { context: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <AppShell pathname={pathname} linkComponent={Link} title="管理画面" items={items} secondary={secondary} context={context}>
      {children}
    </AppShell>
  );
}
