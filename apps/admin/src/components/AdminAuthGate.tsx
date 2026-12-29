'use client';

import { BigButton, Card, Logo, Spinner } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { useAdminData } from '@/providers/AdminProviders';

export function useAdminSession() {
  const data = useAdminData();
  return useQuery({
    queryKey: ['admin-session'],
    queryFn: () => data.auth.getSession('admin'),
    placeholderData: (prev) => prev,
  });
}

/**
 * Garde d'accès fail-closed du back-office FastLivrô (complète src/middleware.ts).
 * Refuse tout affichage tant que la session administrateur n'est pas confirmée.
 */
export function AdminAuthGate({
  children,
  requireAuth = true,
}: {
  children: ReactNode;
  requireAuth?: boolean;
}) {
  const { data: session, isLoading } = useAdminSession();

  if (!requireAuth) {
    return <>{children}</>;
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface-subtle p-6">
        <Spinner size="lg" label="Vérification de votre accès administrateur…" />
      </div>
    );
  }

  if (session && session.user.role === 'admin') {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-subtle p-6">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-5 text-center">
        <div className="flex justify-center">
          <Logo size="md" subtitle="Admin" />
        </div>
        <h1 className="text-xl font-extrabold text-ink-950">Accès réservé à l&apos;équipe FastLivrô</h1>
        <p className="text-sm text-ink-500">
          Connectez-vous avec un compte administrateur autorisé pour accéder au centre de pilotage.
        </p>
        <Link href="/login" className="block">
          <BigButton variant="primary">Se connecter</BigButton>
        </Link>
      </Card>
    </div>
  );
}
