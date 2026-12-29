import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import { DriverProviders } from '@/providers/DriverProviders';

import './globals.css';

export const metadata: Metadata = {
  title: 'FastLivrô Livreur – Cockpit coursier Abidjan',
  description:
    'Passez en ligne, recevez les courses proches de vous, gain net connu d’avance et retrait chaque jour sur Wave ou Orange Money.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0E0E10',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-surface-muted text-ink-950">
        <DriverProviders>{children}</DriverProviders>
      </body>
    </html>
  );
}
