import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { AdminProviders } from '@/providers/AdminProviders';

import './globals.css';

export const metadata: Metadata = {
  title: 'FastLivrô Admin – Centre de pilotage Abidjan',
  description:
    'Pilotage temps réel des livraisons, validation des livreurs, dispatch et finances FastLivrô.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-surface-subtle text-ink-950">
        <AdminProviders>{children}</AdminProviders>
      </body>
    </html>
  );
}
