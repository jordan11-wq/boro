'use client';

import { BigButton, Card, Logo } from '@boro/ui';
import Link from 'next/link';

export default function ClientAppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F6F3] p-6">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="md" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-ink-950">Une erreur est survenue</h1>
          <p className="text-sm text-ink-500">
            Impossible de charger cet écran pour le moment. Réessayez ou revenez à l&apos;accueil.
          </p>
        </div>
        <div className="space-y-2.5">
          <BigButton variant="primary" onClick={() => reset()}>
            Réessayer
          </BigButton>
          <Link href="/" className="block">
            <BigButton variant="outline">Retour à l&apos;accueil</BigButton>
          </Link>
        </div>
      </Card>
    </main>
  );
}
