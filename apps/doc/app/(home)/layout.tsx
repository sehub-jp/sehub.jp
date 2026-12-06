import { HomeLayout } from 'fumadocs-ui/layouts/home';
import type { ReactNode } from 'react';
import { GitHubLink } from '@/components/github-link';
import { baseOptions, githubUrl } from '@/lib/layout.shared';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <HomeLayout
      {...baseOptions}
      // トップページでは Fumadocs 標準の GitHub アイコンとテーマ切り替えを使わない。
      githubUrl={undefined}
      themeSwitch={{ enabled: false }}
      links={[
        ...(baseOptions.links ?? []),
        { type: 'custom', secondary: true, children: <GitHubLink href={githubUrl} /> },
      ]}
    >
      {children}
    </HomeLayout>
  );
}
