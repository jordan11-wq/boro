'use client';

import { BigButton, Card, Logo, Spinner } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { useDriverData } from '@/providers/DriverProviders';

export function useDriverSession() {
  const data = useDriverData();
  return useQuery({
    queryKey: ['driver-session'],
    queryFn: () => data.auth.getSession('livreur'),
  });
}

/**
 * Garde d'accès fail-closed pour l'application Livreur (export statique Capacitor).
 * Refuse l'affichage tant que la session livreur n'est pas vérifiée.
 */
export function DriverAuthGate({
  children,
  requireAuth = true,
}: {
  children: ReactNode;
  requireAuth?: boolean;
}) {
  const { data: session, isLoading } = useDriverSession();

  if (!requireAuth) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 p-6">
        <Spinner size="lg" label="Vérification de votre compte livreur…" />
      </div>
    );
  }

  if (session) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 p-6">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="md" subtitle="Livreur" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-ink-950">Connexion livreur requise</h1>
          <p className="text-sm text-ink-500">
            Connectez-vous avec votre numéro +225 pour accéder au cockpit FastLivrô Livreur.
          </p>
        </div>
        <div className="space-y-2.5">
          <Link href="/connexion" className="block">
            <BigButton variant="primary">Se connecter (+225)</BigButton>
          </Link>
          <Link href="/inscription?etape=1" className="block">
            <BigButton variant="outline">Devenir livreur FastLivrô</BigButton>
          </Link>
        </div>
      </Card>
    </div>
  );
}
