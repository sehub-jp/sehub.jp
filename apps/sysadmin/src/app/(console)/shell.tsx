"use client";

import { HomeIcon, ShieldCheckIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AppShell } from "@sehub/ui/app-shell";

const items = [
  { label: "ホーム", href: "/", icon: <HomeIcon aria-hidden="true" /> },
  { label: "運営者", href: "/operators", icon: <ShieldCheckIcon aria-hidden="true" /> },
];

export function Shell({ account, children }: { account: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  return (
    <AppShell pathname={pathname} linkComponent={Link} title="運営管理" items={items} account={account}>
      {children}
    </AppShell>
  );
}
