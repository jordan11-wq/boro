'use client';

import { sanitizeInternalRedirect } from '@boro/core';
import { BigButton, Logo, VehicleIllustration } from '@boro/ui';
import { useMutation } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';

import { useClientData } from '@/providers/ClientProviders';

function ClientLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeInternalRedirect(searchParams.get('next'), '/accueil');
  const data = useClientData();

  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);

  const sendOtpMutation = useMutation({
    mutationFn: () => data.auth.sendOtp(phone),
    onSuccess: ({ normalizedPhone }) => {
      router.push(
        `/connexion/code?tel=${encodeURIComponent(normalizedPhone)}&next=${encodeURIComponent(nextPath)}`,
      );
    },
    onError: (err) => {
      setError(
        err instanceof Error
          ? err.message
          : 'Numéro +225 invalide : 10 chiffres requis (ex. 07 08 45 21 90).',
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phone.trim()) {
      setError('Veuillez saisir votre numéro de téléphone +225.');
      return;
    }
    sendOtpMutation.mutate();
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F7F6F3] px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-6 left-6 hidden select-none items-end gap-3 opacity-90 xl:flex"
      >
        <div className="rounded-2xl bg-white/80 p-3 shadow-card ring-1 ring-black/5">
          <VehicleIllustration type="bachee" className="h-16 w-24" />
        </div>
        <div className="-ml-4 mb-2 rounded-2xl bg-white/90 p-3 shadow-card ring-1 ring-black/5">
          <VehicleIllustration type="moto" className="h-14 w-20" />
        </div>
      </div>

      <div className="relative z-10 w-full max-w-[440px] rounded-2xl border border-[#EAE6E0] bg-white p-6 shadow-[0_14px_45px_rgba(14,14,16,0.06)] sm:p-8">
        <div className="flex flex-col items-center text-center">
          <Link href="/" aria-label="Retour à l'accueil FastLivrô">
            <Logo size="md" stacked subtitle="Livraison" />
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink-950">
            Connexion à votre compte
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Entrez votre numéro +225 pour recevoir un code SMS à 6 chiffres.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="login-phone" className="block text-xs font-bold text-ink-700">
              Numéro de téléphone
            </label>
            <div className="flex min-h-[52px] overflow-hidden rounded-xl border border-[#DCD7CF] bg-white transition-colors focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
              <span className="flex shrink-0 items-center border-r border-[#EAE6E0] bg-[#FAF8F5] px-3.5 font-mono text-sm font-bold text-ink-950">
                +225
              </span>
              <input
                id="login-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="07 08 45 21 90"
                className="w-full bg-transparent px-3.5 text-base font-medium text-ink-950 placeholder:text-ink-400 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg"
            >
              {error}
            </p>
          )}

          <BigButton type="submit" variant="primary" loading={sendOtpMutation.isPending}>
            Recevoir le code par SMS
          </BigButton>

          <p className="flex items-center justify-center gap-2 text-xs text-ink-500">
            <ShieldCheck className="h-4 w-4 shrink-0 text-status-success-fg" />
            <span>Votre numéro reste protégé pendant toute la livraison.</span>
          </p>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Nouveau sur FastLivrô ?{' '}
          <Link
            href={`/inscription?next=${encodeURIComponent(nextPath)}`}
            className="font-bold text-brand-600 hover:underline"
          >
            Créer un compte gratuitement
          </Link>
        </p>
      </div>

      <div className="relative z-10 mt-6 flex items-center gap-4 text-xs text-ink-400">
        <Link href="/" className="hover:text-ink-700">
          ← Retour à l&apos;accueil
        </Link>
        <span>·</span>
        <span>FastLivrô · Livraison 100 % colis à Abidjan</span>
      </div>
    </div>
  );
}

export default function ClientLoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-ink-500">Chargement…</div>}>
      <ClientLoginContent />
    </Suspense>
  );
}
