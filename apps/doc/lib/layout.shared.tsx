import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { Logo } from '@/components/logo';

export const githubUrl = 'https://github.com/sehub-jp/sehub.jp';

export const baseOptions: BaseLayoutProps = {
  nav: {
    title: (
      <>
        <Logo />
        <span className="font-semibold">Sehub Docs</span>
      </>
    ),
  },
  githubUrl,
  links: [
    { text: 'ドキュメント', url: '/docs', active: 'nested-url' },
    { text: 'ホーム', url: 'https://sehub.jp', external: true },
    { text: 'ツール', url: 'https://tool.sehub.jp', external: true },
  ],
};
