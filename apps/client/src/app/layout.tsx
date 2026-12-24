import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { ClientProviders } from '@/providers/ClientProviders';

import './globals.css';

export const metadata: Metadata = {
  title: 'Nomax – Livraison de colis à la demande à Abidjan',
  description:
    'Commandez un livreur en moto ou véhicule à Abidjan, prix fixe avant validation et suivi GPS en direct.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F2541B',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-[#FAF8F5] text-ink-950 selection:bg-brand-500/20 selection:text-brand-700">
        <ClientProviders>{children}</ClientProviders>
      </body>
    </html>
  );
}
