'use client';

import { BigButton, Card, Logo, MapView, PhoneInput } from '@boro/ui';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { useDriverData } from '@/providers/DriverProviders';

export default function DriverLoginPage() {
  const router = useRouter();
  const data = useDriverData();
  const [phone, setPhone] = useState('07 79 34 12 08');
  const [error, setError] = useState<string | null>(null);

  const sendOtpMutation = useMutation({
    mutationFn: () => data.auth.sendOtp(phone),
    onSuccess: ({ normalizedPhone }) => {
      router.push(`/connexion/code?tel=${encodeURIComponent(normalizedPhone)}`);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Numéro +225 invalide.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    sendOtpMutation.mutate();
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-surface lg:grid-cols-2">
      <section className="flex flex-col justify-between bg-ink-950 p-6 text-white sm:p-10 lg:p-14">
        <Link href="/">
          <Logo size="md" subtitle="Livreur" inverted />
        </Link>

        <div className="mx-auto w-full max-w-md space-y-6 py-10">
          <div className="space-y-2">
            <h1 className="text-3xl font-extrabold tracking-tight text-white">
              Connexion Cockpit Livreur
            </h1>
            <p className="text-base text-ink-400">
              Entrez votre numéro +225 pour recevoir votre code SMS et passer en ligne à Abidjan.
            </p>
          </div>

          <Card padding="lg" className="text-ink-950">
            <form onSubmit={handleSubmit} className="space-y-5">
              <PhoneInput
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                error={error ?? undefined}
              />
              <BigButton type="submit" variant="primary" loading={sendOtpMutation.isPending}>
                Recevoir mon code SMS
              </BigButton>
            </form>
          </Card>

          <p className="text-center text-sm text-ink-400">
            Pas encore livreur Bôrô ?{' '}
            <Link href="/inscription?etape=1" className="font-bold text-brand-400 hover:underline">
              Déposer mon dossier (7 étapes)
            </Link>
          </p>
        </div>

        <p className="text-xs text-ink-500">
          Bôrô Livreur · Paiement quotidien Wave &amp; Orange Money
        </p>
      </section>

      <section className="hidden lg:block">
        <MapView
          mode="heatmap"
          trafficBadge="Marcory, Plateau & Cocody · Forte demande"
          heightClassName="h-full rounded-none border-0"
        />
      </section>
    </div>
  );
}
