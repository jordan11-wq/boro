'use client';

import { BigButton, Card, Logo, OtpInput, PhoneInput } from '@boro/ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';

import { useAdminData } from '@/providers/AdminProviders';

export default function AdminLoginPage() {
  const router = useRouter();
  const data = useAdminData();
  const queryClient = useQueryClient();

  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtpMutation = useMutation({
    mutationFn: () => data.auth.sendOtp(phone),
    onSuccess: () => {
      setOtpSent(true);
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Numéro +225 invalide.');
    },
  });

  const loginMutation = useMutation({
    mutationFn: () => data.auth.verifyOtp(phone, code, 'admin'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-session'] });
      router.push('/');
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Identifiants ou accès non autorisés.');
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!otpSent) {
      sendOtpMutation.mutate();
      return;
    }
    loginMutation.mutate();
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-muted p-4">
      <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-6">
        <div className="space-y-2">
          <Logo size="md" subtitle="Admin" />
          <h1 className="pt-2 text-2xl font-extrabold text-ink-950">Connexion Back-office</h1>
          <p className="text-sm text-ink-500">
            Accès strictement réservé à l&apos;équipe Bôrô (Super-admin, Dispatch, Support,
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
            <OtpInput
              length={6}
              label="Code SMS à 6 chiffres"
              value={code}
              onChange={setCode}
              error={error ?? undefined}
            />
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
