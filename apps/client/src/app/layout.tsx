import '@fontsource/jetbrains-mono/latin-500.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { ClientProviders } from '@/providers/ClientProviders';

import './globals.css';

export const metadata: Metadata = {
  title: 'FastLivrô – Livraison de colis à la demande à Abidjan',
  description:
    'Commandez un livreur en moto ou véhicule à Abidjan, prix fixe avant validation et suivi GPS en direct.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F4F7FB' },
    { media: '(prefers-color-scheme: dark)', color: '#0B1220' },
  ],
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem('nomax-theme');var t=(s==='dark'||s==='light')?s:(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-brand-500/20 selection:text-brand-700">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
