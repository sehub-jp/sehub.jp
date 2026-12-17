import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { AuthButton } from '@sehub/auth/auth-button';
import { Logo } from '@/components/logo';

export const githubUrl = 'https://github.com/sehub-jp/sehub.jp';

/** ヘッダー右側のログイン / ログアウト(Supabase 未設定なら何も表示しない)。 */
export const authLink = {
  type: 'custom' as const,
  secondary: true,
  children: <AuthButton className="text-sm text-fd-muted-foreground transition-colors hover:text-fd-foreground" />,
};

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
    { text: '企業', url: 'https://sehub.jp/companies', external: true },
    authLink,
  ],
};
