'use client';

import { ACCOUNT_TYPE_LABELS, sanitizeInternalRedirect, type AccountType } from '@boro/core';
import { BigButton, Logo, VehicleIllustration } from '@boro/ui';
import { useMutation } from '@tanstack/react-query';
import { Store, User } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState, type FormEvent } from 'react';

import { useClientData } from '@/providers/ClientProviders';

const COMMUNES = [
  'Yopougon',
  'Cocody',
  'Marcory',
  'Plateau',
  'Adjamé',
  'Treichville',
  'Koumassi',
  'Port-Bouët',
  'Abobo',
] as const;

function ClientRegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeInternalRedirect(searchParams.get('next'), '/accueil');
  const data = useClientData();

  const [phone, setPhone] = useState('');
  const [fullName, setFullName] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('particulier');
  const [shopName, setShopName] = useState('');
  const [commune, setCommune] = useState<string>('Yopougon');
  const [acceptOffers, setAcceptOffers] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtpMutation = useMutation({
    mutationFn: () => data.auth.sendOtp(phone),
    onSuccess: ({ normalizedPhone }) => {
      const params = new URLSearchParams({
        tel: normalizedPhone,
        nom: fullName.trim(),
        type: accountType,
        commune,
        next: nextPath,
      });
      if (accountType === 'professionnel' && shopName.trim()) {
        params.set('shop', shopName.trim());
      }
      router.push(`/connexion/code?${params.toString()}`);
    },
    onError: (err) => {
      setError(
        err instanceof Error
          ? err.message
          : 'Numéro +225 invalide : saisissez 10 chiffres (ex. 07 08 45 21 90).',
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Veuillez indiquer votre nom complet.');
      return;
    }
    if (!phone.trim()) {
      setError('Veuillez indiquer votre numéro de téléphone +225.');
      return;
    }
    sendOtpMutation.mutate();
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#F7F6F3] px-4 py-10">
      {/* Décor discret flotte de véhicules en bas à gauche (style Lalamove) */}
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
        <div className="-ml-4 rounded-2xl bg-white/80 p-3 shadow-card ring-1 ring-black/5">
          <VehicleIllustration type="tricycle" className="h-14 w-20" />
        </div>
      </div>

      {/* Carte d'inscription centrale épurée (style Lalamove) */}
      <div className="relative z-10 w-full max-w-[460px] rounded-2xl border border-[#EAE6E0] bg-white p-6 shadow-[0_14px_45px_rgba(14,14,16,0.06)] sm:p-8">
        <div className="flex flex-col items-center text-center">
          <Link href="/" aria-label="Retour à l'accueil Nomax">
            <Logo size="md" stacked subtitle="Livraison" />
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink-950">
            Créer un compte gratuitement
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Inscrivez-vous en 30 secondes pour commander un livreur à Abidjan.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Téléphone +225 style Lalamove */}
          <div className="space-y-1.5">
            <label htmlFor="signup-phone" className="block text-xs font-bold text-ink-700">
              Numéro de téléphone (Côte d&apos;Ivoire)
            </label>
            <div className="flex min-h-[52px] overflow-hidden rounded-xl border border-[#DCD7CF] bg-white transition-colors focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/15">
              <span className="flex shrink-0 items-center gap-1.5 border-r border-[#EAE6E0] bg-[#FAF8F5] px-3.5 font-mono text-sm font-bold text-ink-950">
                +225
              </span>
              <input
                id="signup-phone"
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

          {/* Nom complet */}
          <div className="space-y-1.5">
            <label htmlFor="signup-name" className="block text-xs font-bold text-ink-700">
              Nom complet
            </label>
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ex. Kouadio Serge"
              className="min-h-[50px] w-full rounded-xl border border-[#DCD7CF] bg-white px-3.5 text-sm font-medium text-ink-950 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/15"
            />
          </div>

          {/* Type de compte */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setAccountType('particulier')}
              className={
                accountType === 'particulier'
                  ? 'flex items-center gap-2 rounded-xl border-2 border-brand-500 bg-brand-50/50 px-3 py-2.5 text-left text-xs font-bold text-ink-950'
                  : 'flex items-center gap-2 rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] px-3 py-2.5 text-left text-xs font-semibold text-ink-700 hover:bg-white'
              }
            >
              <User className="h-4 w-4 shrink-0 text-brand-500" />
              <span>{ACCOUNT_TYPE_LABELS.particulier}</span>
            </button>
            <button
              type="button"
              onClick={() => setAccountType('professionnel')}
              className={
                accountType === 'professionnel'
                  ? 'flex items-center gap-2 rounded-xl border-2 border-brand-500 bg-brand-50/50 px-3 py-2.5 text-left text-xs font-bold text-ink-950'
                  : 'flex items-center gap-2 rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] px-3 py-2.5 text-left text-xs font-semibold text-ink-700 hover:bg-white'
              }
            >
              <Store className="h-4 w-4 shrink-0 text-brand-500" />
              <span>Commerce / Pro</span>
            </button>
          </div>

          {accountType === 'professionnel' && (
            <div className="space-y-1.5">
              <label htmlFor="signup-shop" className="block text-xs font-bold text-ink-700">
                Nom de la boutique ou entreprise
              </label>
              <input
                id="signup-shop"
                type="text"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                placeholder="Ex. Boutique Amina"
                className="min-h-[48px] w-full rounded-xl border border-[#DCD7CF] bg-white px-3.5 text-sm font-medium text-ink-950 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
              />
            </div>
          )}

          {/* Commune habituelle */}
          <div className="space-y-1.5">
            <label htmlFor="signup-commune" className="block text-xs font-bold text-ink-700">
              Commune à Abidjan
            </label>
            <select
              id="signup-commune"
              value={commune}
              onChange={(e) => setCommune(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-[#DCD7CF] bg-white px-3.5 text-sm font-medium text-ink-950 focus:border-brand-500 focus:outline-none"
            >
              {COMMUNES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Case offres & politique */}
          <label className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-ink-500">
            <input
              type="checkbox"
              checked={acceptOffers}
              onChange={(e) => setAcceptOffers(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-ink-200 accent-brand-500"
            />
            <span>
              Je souhaite recevoir les offres et promotions Nomax par SMS / WhatsApp (facultatif).
            </span>
          </label>

          <p className="text-center text-[11px] leading-relaxed text-ink-400">
            En cliquant sur « S&apos;inscrire gratuitement », vous acceptez nos{' '}
            <span className="font-semibold text-brand-600">Conditions d&apos;utilisation</span> et
            notre <span className="font-semibold text-brand-600">Politique de confidentialité</span>.
          </p>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg"
            >
              {error}
            </p>
          )}

          <BigButton type="submit" variant="primary" loading={sendOtpMutation.isPending}>
            S&apos;inscrire gratuitement
          </BigButton>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Vous avez déjà un compte ?{' '}
          <Link
            href={`/connexion?next=${encodeURIComponent(nextPath)}`}
            className="font-bold text-brand-600 hover:underline"
          >
            Se connecter
          </Link>
        </p>
      </div>

      <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-4 text-xs text-ink-400">
        <Link href="/" className="hover:text-ink-700">
          ← Retour à l&apos;accueil
        </Link>
        <span>·</span>
        <span>Nomax Abidjan · +225</span>
      </div>
    </div>
  );
}

export default function ClientRegisterPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-ink-500">Chargement…</div>}>
      <ClientRegisterContent />
    </Suspense>
  );
}
