'use client';

import { formatCiPhone } from '@boro/core';
import { BigButton, Card, Countdown, Logo, MapView, OtpInput } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';

import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

function DriverOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get('tel') ?? '';
  const data = useDriverData();
  const queryClient = useQueryClient();
  const setActiveDriverId = useDriverStore((s) => s.setActiveDriverId);

  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [resendInfo, setResendInfo] = useState<string | null>(null);
  const lastAutoSubmittedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const resendMutation = useMutation({
    mutationFn: () => data.auth.sendOtp(phone),
    onSuccess: () => {
      setSecondsLeft(60);
      setResendInfo('Un nouveau code SMS vient d’être envoyé.');
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Impossible de renvoyer le code SMS.');
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (overrideCode?: string) => {
      if (!phone) {
        throw new Error('Numéro de téléphone manquant. Veuillez recommencer.');
      }
      return data.auth.verifyOtp(phone, (overrideCode ?? code).trim(), 'livreur');
    },
    onSuccess: (session) => {
      setActiveDriverId(session.user.id);
      queryClient.setQueryData(['driver-session'], session);
      void queryClient.invalidateQueries({ queryKey: ['driver-session'] });
      router.push('/');
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Code invalide.');
    },
  });

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    setError(null);
    if (
      nextCode.length === 6 &&
      nextCode !== lastAutoSubmittedCodeRef.current &&
      !verifyMutation.isPending
    ) {
      lastAutoSubmittedCodeRef.current = nextCode;
      verifyMutation.mutate(nextCode);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (code.trim().length !== 6) {
      setError('Veuillez saisir les 6 chiffres du code reçu par SMS.');
      return;
    }
    lastAutoSubmittedCodeRef.current = code.trim();
    verifyMutation.mutate(code.trim());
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
              Code SMS à 6 chiffres envoyé au{' '}
              <strong className="text-white">
                {phone ? formatCiPhone(phone) : 'votre numéro'}
              </strong>
            </p>
          </div>

          <Card padding="lg" className="text-ink-950">
            <form onSubmit={handleSubmit} className="space-y-6">
              <OtpInput
                length={6}
                label="Code SMS à 6 chiffres"
                value={code}
                onChange={handleCodeChange}
                error={error ?? undefined}
              />
              <div className="flex items-center justify-between rounded-2xl bg-surface-muted px-4 py-3">
                <div className="text-sm">
                  {secondsLeft > 0 ? (
                    <span className="font-medium text-ink-700">
                      Renvoi du SMS dans {secondsLeft} s
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={resendMutation.isPending || !phone}
                      onClick={() => resendMutation.mutate()}
                      className="font-bold text-brand-600 hover:underline disabled:opacity-50"
                    >
                      {resendMutation.isPending ? 'Envoi…' : 'Renvoyer le code SMS'}
                    </button>
                  )}
                  {resendInfo && (
                    <p className="mt-1 text-xs font-semibold text-status-success-fg">
                      {resendInfo}
                    </p>
                  )}
                </div>
                <Countdown seconds={secondsLeft} totalSeconds={60} size={54} />
              </div>
              <BigButton type="submit" variant="primary" loading={verifyMutation.isPending}>
                Accéder au cockpit livreur
              </BigButton>
            </form>
          </Card>

          <p className="text-center text-xs text-ink-400">
            Mauvais numéro ?{' '}
            <Link href="/connexion" className="font-bold text-brand-400 hover:underline">
              Modifier le numéro
            </Link>
          </p>
        </div>

        <p className="text-xs text-ink-500">Sécurité SMS · FastLivrô Livreur</p>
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
