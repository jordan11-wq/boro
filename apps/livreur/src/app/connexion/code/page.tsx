'use client';

import { formatCiPhone } from '@boro/core';
import { BigButton, Card, Countdown, Logo, MapView, OtpInput } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type FormEvent } from 'react';

import { useDriverData } from '@/providers/DriverProviders';

function DriverOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get('tel') ?? '+2250779341208';
  const data = useDriverData();
  const queryClient = useQueryClient();

  const [code, setCode] = useState('123456');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const verifyMutation = useMutation({
    mutationFn: () => data.auth.verifyOtp(phone, code, 'livreur'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['driver-session'] });
      router.push('/');
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Code invalide.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    verifyMutation.mutate();
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-surface lg:grid-cols-2">
      <section className="flex flex-col justify-between bg-ink-950 p-6 text-white sm:p-10 lg:p-14">
        <Link href="/connexion">
          <Logo size="md" subtitle="Livreur" inverted />
        </Link>

        <div className="mx-auto w-full max-w-md space-y-6 py-10">
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Vérifiez votre numéro
            </h1>
            <p className="text-base text-ink-400">
              Code SMS envoyé au <strong className="text-white">{formatCiPhone(phone)}</strong>{' '}
              <span className="text-xs text-brand-400">(démo : 123456)</span>
            </p>
          </div>

          <Card padding="lg" className="text-ink-950">
            <form onSubmit={handleSubmit} className="space-y-6">
              <OtpInput
                length={6}
                label="Code SMS à 6 chiffres"
                value={code}
                onChange={setCode}
                error={error ?? undefined}
              />
              <div className="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3">
                <span className="text-sm font-medium text-ink-700">
                  {secondsLeft > 0 ? `Renvoi du SMS dans ${secondsLeft} s` : 'Code expiré ?'}
                </span>
                <Countdown seconds={secondsLeft} totalSeconds={60} size={54} />
              </div>
              <BigButton type="submit" variant="primary" loading={verifyMutation.isPending}>
                Accéder au cockpit livreur
              </BigButton>
            </form>
          </Card>
        </div>

        <p className="text-xs text-ink-500">Sécurité SMS · Bôrô Livreur</p>
      </section>

      <section className="hidden lg:block">
        <MapView
          mode="heatmap"
          trafficBadge="Trafic fluide · Pont HKB dégagé"
          heightClassName="h-full rounded-none border-0"
        />
      </section>
    </div>
  );
}

export default function DriverOtpPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <DriverOtpContent />
    </Suspense>
  );
}
