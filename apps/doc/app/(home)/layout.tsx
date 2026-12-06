import { HomeLayout } from 'fumadocs-ui/layouts/home';
import type { ReactNode } from 'react';
import { GitHubLink } from '@/components/github-link';
import { SearchTrigger } from '@/components/search-trigger';
import { authLink, baseOptions, githubUrl } from '@/lib/layout.shared';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <HomeLayout
      {...baseOptions}
      // トップページでは Fumadocs 標準の GitHub アイコン・検索ボタン・テーマ切り替えを使わない。
      githubUrl={undefined}
      themeSwitch={{ enabled: false }}
      searchToggle={{ enabled: false }}
      links={[
        ...(baseOptions.links ?? []).filter((link) => link !== authLink),
        { type: 'custom', secondary: true, children: <SearchTrigger /> },
        authLink,
        { type: 'custom', secondary: true, children: <GitHubLink href={githubUrl} /> },
      ]}
    >
      {children}
    </HomeLayout>
  );
}
