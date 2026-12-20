'use client';

import { BigButton, Card, Logo } from '@boro/ui';
import Link from 'next/link';

export default function AdminAppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-subtle p-6">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="md" subtitle="Admin" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-ink-950">Incident d&apos;affichage</h1>
          <p className="text-sm text-ink-500">
            Une erreur inattendue s&apos;est produite sur le back-office. Réessayez ou reconnectez-vous.
          </p>
        </div>
        <div className="space-y-2.5">
          <BigButton variant="dark" onClick={() => reset()}>
            Recharger la vue
          </BigButton>
          <Link href="/login" className="block">
            <BigButton variant="outline">Page de connexion</BigButton>
          </Link>
        </div>
      </Card>
    </main>
  );
}
