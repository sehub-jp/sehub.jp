import './globals.css';
import { Analytics } from '@sehub/ui/analytics';
import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';

export const metadata = { title: { default: 'Sehub Docs', template: '%s | Sehub Docs' } };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="ja" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col">
        <RootProvider>{children}</RootProvider>
        <Analytics gtmId="GTM-WK2WGZP2" />
      </body>
    </html>
  );
}
