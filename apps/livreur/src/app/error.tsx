'use client';

import { BigButton, Card, Logo } from '@boro/ui';
import Link from 'next/link';

export default function DriverAppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink-950 p-6">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="md" subtitle="Livreur" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-ink-950">Erreur temporaire</h1>
          <p className="text-sm text-ink-500">
            Votre connexion ou cet écran a rencontré un problème. Veuillez réessayer.
          </p>
        </div>
        <div className="space-y-2.5">
          <BigButton variant="primary" onClick={() => reset()}>
            Réessayer
          </BigButton>
          <Link href="/" className="block">
            <BigButton variant="outline">Retour au tableau de bord</BigButton>
          </Link>
        </div>
      </Card>
    </main>
  );
}
