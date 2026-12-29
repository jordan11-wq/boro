'use client';

import { sanitizeInternalRedirect } from '@boro/core';
import { BigButton, Card, Logo, OtpInput, PhoneInput } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useRef, useState, type FormEvent } from 'react';

import { useAdminData } from '@/providers/AdminProviders';

function AdminLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const data = useAdminData();
  const queryClient = useQueryClient();

  const nextPath = sanitizeInternalRedirect(searchParams.get('next'), '/');
  const queryErr = searchParams.get('err');
  const initialQueryError =
    queryErr === 'forbidden'
      ? 'Ce numéro n’a pas les droits administrateur FastLivrô.'
      : queryErr === 'config'
        ? 'Configuration Supabase incomplète sur cet environnement.'
        : null;

  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(initialQueryError);
  const lastAutoSubmittedCodeRef = useRef<string | null>(null);

  const sendOtpMutation = useMutation({
    mutationFn: () => data.auth.sendOtp(phone),
    onSuccess: () => {
      setOtpSent(true);
      setCode('');
      lastAutoSubmittedCodeRef.current = null;
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Numéro +225 invalide.');
    },
  });

  const loginMutation = useMutation({
    mutationFn: (overrideCode?: string) =>
      data.auth.verifyOtp(phone, (overrideCode ?? code).trim(), 'admin'),
    onSuccess: (session) => {
      queryClient.setQueryData(['admin-session'], session);
      void queryClient.invalidateQueries({ queryKey: ['admin-session'] });
      if (typeof window !== 'undefined') {
        const basePath = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
        window.location.assign(`${basePath}${nextPath}`);
      } else {
        router.replace(nextPath);
      }
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Identifiants ou accès non autorisés.');
    },
  });

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    setError(null);
    if (
      otpSent &&
      nextCode.length === 6 &&
      nextCode !== lastAutoSubmittedCodeRef.current &&
      !loginMutation.isPending
    ) {
      lastAutoSubmittedCodeRef.current = nextCode;
      loginMutation.mutate(nextCode);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!otpSent) {
      sendOtpMutation.mutate();
      return;
    }
    if (code.trim().length !== 6) {
      setError('Veuillez saisir les 6 chiffres du code SMS.');
      return;
    }
    lastAutoSubmittedCodeRef.current = code.trim();
    loginMutation.mutate(code.trim());
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-muted p-4">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-6">
        <div className="space-y-2">
          <Logo size="md" subtitle="Admin" />
          <h1 className="pt-2 text-2xl font-extrabold text-ink-950">Connexion Back-office</h1>
          <p className="text-sm text-ink-500">
            Accès strictement réservé à l&apos;équipe FastLivrô (Super-admin, Dispatch, Support,
            Comptable).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <PhoneInput
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="07 00 11 22 33"
          />
          {otpSent && (
            <div className="space-y-2">
              <OtpInput
                length={6}
                label="Code SMS à 6 chiffres"
                value={code}
                onChange={handleCodeChange}
                error={error ?? undefined}
              />
              <div className="flex items-center justify-between text-xs text-ink-500">
                <button
                  type="button"
                  onClick={() => {
                    setOtpSent(false);
                    setCode('');
                    lastAutoSubmittedCodeRef.current = null;
                    setError(null);
                  }}
                  className="font-semibold text-ink-600 hover:text-ink-950 hover:underline"
                >
                  Modifier le numéro
                </button>
                <button
                  type="button"
                  disabled={sendOtpMutation.isPending}
                  onClick={() => sendOtpMutation.mutate()}
                  className="font-bold text-brand-600 hover:underline disabled:opacity-50"
                >
                  {sendOtpMutation.isPending ? 'Envoi…' : 'Renvoyer le code'}
                </button>
              </div>
            </div>
          )}
          {!otpSent && error && (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-bg px-3.5 py-2.5 text-xs font-semibold text-status-danger-fg"
            >
              {error}
            </p>
          )}
          <BigButton
            type="submit"
            variant="dark"
            loading={sendOtpMutation.isPending || loginMutation.isPending}
          >
            {otpSent ? 'Accéder au back-office' : 'Recevoir le code par SMS'}
          </BigButton>
        </form>
      </Card>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-ink-500">Chargement…</div>}>
      <AdminLoginContent />
    </Suspense>
  );
}
