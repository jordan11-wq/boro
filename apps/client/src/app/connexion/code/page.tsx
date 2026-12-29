'use client';

import { formatCiPhone, sanitizeInternalRedirect, type AccountType } from '@boro/core';
import { BigButton, Countdown, Logo, OtpInput } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';

import { useClientData } from '@/providers/ClientProviders';

function ClientOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phone = searchParams.get('tel') ?? '';
  const signupName = searchParams.get('nom') ?? '';
  const signupType = (searchParams.get('type') as AccountType | null) ?? 'particulier';
  const signupShop = searchParams.get('shop') ?? '';
  const signupCommune = searchParams.get('commune') ?? 'Yopougon';
  const nextPath = sanitizeInternalRedirect(searchParams.get('next'), '/accueil');

  const data = useClientData();
  const queryClient = useQueryClient();

  const [code, setCode] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [resendInfo, setResendInfo] = useState<string | null>(null);
  const lastAutoSubmittedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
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
      const session = await data.auth.verifyOtp(phone, (overrideCode ?? code).trim(), 'client');
      if (signupName.trim().length >= 2) {
        await data.auth.updateProfile(session.user.id, {
          fullName: signupName.trim(),
          accountType: signupType,
          shopName: signupType === 'professionnel' ? signupShop.trim() || undefined : undefined,
          commune: signupCommune,
        });
      }
      return session;
    },
    onSuccess: (session) => {
      queryClient.setQueryData(['client-session'], session);
      void queryClient.invalidateQueries({ queryKey: ['client-session'] });
      router.push(nextPath);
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F6F3] px-4 py-10">
      <div className="w-full max-w-[440px] rounded-2xl border border-[#EAE6E0] bg-white p-6 shadow-[0_14px_45px_rgba(14,14,16,0.06)] sm:p-8">
        <div className="flex flex-col items-center text-center">
          <Link href="/" aria-label="Retour à l'accueil FastLivrô">
            <Logo size="md" />
          </Link>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-ink-950">
            Vérifiez votre numéro
          </h1>
          <p className="mt-1.5 text-sm text-ink-500">
            Code SMS à 6 chiffres envoyé au{' '}
            <strong className="font-mono text-ink-950">
              {phone ? formatCiPhone(phone) : 'votre numéro'}
            </strong>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <OtpInput
            length={6}
            label="Code SMS à 6 chiffres"
            value={code}
            onChange={handleCodeChange}
            error={error ?? undefined}
          />

          <div className="flex items-center justify-between rounded-2xl bg-[#FAF8F5] px-4 py-3">
            <div className="text-sm">
              <p className="font-semibold text-ink-950">Vous n&apos;avez rien reçu ?</p>
              {secondsLeft > 0 ? (
                <p className="text-xs text-ink-500">Renvoi disponible après {secondsLeft} s</p>
              ) : (
                <button
                  type="button"
                  disabled={resendMutation.isPending}
                  onClick={() => resendMutation.mutate()}
                  className="text-xs font-bold text-brand-600 hover:underline disabled:opacity-50"
                >
                  {resendMutation.isPending ? 'Envoi…' : 'Renvoyer le code SMS'}
                </button>
              )}
              {resendInfo && (
                <p className="mt-1 text-xs font-semibold text-status-success-fg">{resendInfo}</p>
              )}
            </div>
            <Countdown seconds={secondsLeft} totalSeconds={60} size={52} />
          </div>

          <BigButton type="submit" variant="primary" loading={verifyMutation.isPending}>
            {signupName ? 'Valider et accéder à la commande' : 'Valider le code'}
          </BigButton>
        </form>

        <p className="mt-5 text-center text-xs text-ink-500">
          Mauvais numéro ?{' '}
          <Link
            href={signupName ? `/inscription?next=${encodeURIComponent(nextPath)}` : '/connexion'}
            className="font-bold text-brand-600 hover:underline"
          >
            Modifier le numéro
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ClientOtpPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-ink-500">Chargement…</div>}>
      <ClientOtpContent />
    </Suspense>
  );
}
