'use client';

import type { ProfileRecord } from '@boro/core/data';
import { BigButton, Card, Logo, Spinner } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';

import { useClientData } from '@/providers/ClientProviders';

export function useClientSession() {
  const data = useClientData();
  return useQuery({
    queryKey: ['client-session'],
    queryFn: () => data.auth.getSession('client'),
    placeholderData: (prev) => prev,
  });
}

export function getClientInitials(profile: ProfileRecord | null | undefined): string {
  const name = profile?.fullName?.trim() || 'FastLivrô';
  const parts = name.split(/\s+/).filter(Boolean);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

/**
 * Garde d'accès côté client : exige une session utilisateur authentifiée
 * avant d'accéder aux écrans de commande, suivi, portefeuille ou profil.
 */
export function ClientAuthGate({
  children,
  requireAuth = false,
  redirectTo = '/inscription?next=/accueil',
}: {
  children: ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}) {
  const router = useRouter();
  const { data: session, isLoading } = useClientSession();

  useEffect(() => {
    if (requireAuth && !isLoading && !session) {
      router.replace(redirectTo);
    }
  }, [requireAuth, isLoading, session, router, redirectTo]);

  if (!requireAuth) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F6F3] p-6">
        <Spinner size="lg" label="Vérification de votre compte…" />
      </div>
    );
  }

  if (session) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F6F3] p-6">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="md" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-extrabold text-ink-950">Connexion requise</h1>
          <p className="text-sm text-ink-500">
            Créez votre compte gratuit avec votre numéro +225 ou connectez-vous pour continuer.
          </p>
        </div>
        <div className="space-y-2.5">
          <Link href={redirectTo} className="block">
            <BigButton variant="primary">Créer un compte gratuitement</BigButton>
          </Link>
          <Link href="/connexion?next=/accueil" className="block">
            <BigButton variant="outline">J&apos;ai déjà un compte · Se connecter</BigButton>
          </Link>
        </div>
      </Card>
    </div>
  );
}
