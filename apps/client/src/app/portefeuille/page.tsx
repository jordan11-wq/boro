'use client';

import { formatFcfa } from '@boro/core';
import { BigButton, Card, PriceTag, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { useState } from 'react';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';
import { useToast } from '@/providers/ToastProvider';

const TOPUP_PRESETS = [2000, 5000, 10000] as const;

function ClientWalletContent() {
  const data = useClientData();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: session } = useClientSession();
  const clientId = session?.user.id ?? '';

  const [selectedAmount, setSelectedAmount] = useState<number>(5000);
  const [provider, setProvider] = useState<'Wave' | 'Orange Money'>('Wave');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: wallet } = useQuery({
    queryKey: ['wallet', clientId],
    queryFn: () => data.wallet.getWallet(clientId),
    enabled: Boolean(clientId),
  });

  const topUpMutation = useMutation({
    mutationFn: () => data.wallet.topUpWallet(clientId, selectedAmount, provider),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wallet', clientId] });
      const msg = `Recharge de ${formatFcfa(selectedAmount)} via ${provider} enregistrée.`;
      setFeedback(msg);
      toast.success('Portefeuille rechargé', msg);
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Recharge impossible pour le moment.';
      setFeedback(msg);
      toast.error('Recharge refusée', msg);
    },
  });

  const movements = wallet?.movements ?? [];

  return (
    <ClientWebShell
      active="portefeuille"
      pageTitle="Mon portefeuille"
      pageSubtitle="Rechargez à l'avance via Wave ou Orange Money pour régler vos courses en un clic."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
        <Card
          padding="lg"
          className="flex flex-col justify-between gap-6 border-ink-950 bg-ink-950 text-white"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm text-ink-200">
                <Wallet className="h-4 w-4 text-brand-400" />
                Solde disponible
              </span>
              <StatusBadge label="Mobile Money CI" tone="success" showDot={false} />
            </div>
            <p className="mt-3 font-mono text-4xl font-extrabold tabular-nums">
              {formatFcfa(wallet?.balanceFcfa ?? 0)}
            </p>
          </div>

          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              {TOPUP_PRESETS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setSelectedAmount(amount)}
                  className={
                    selectedAmount === amount
                      ? 'rounded-xl bg-brand-500 py-2 font-mono text-xs font-bold text-white tabular-nums'
                      : 'rounded-xl bg-white/10 py-2 font-mono text-xs font-semibold text-white/80 tabular-nums hover:bg-white/20'
                  }
                >
                  +{formatFcfa(amount)}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['Wave', 'Orange Money'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={
                    provider === p
                      ? 'rounded-xl border border-brand-400 bg-white/15 py-2 text-xs font-bold text-white'
                      : 'rounded-xl border border-white/10 bg-white/5 py-2 text-xs font-medium text-white/70'
                  }
                >
                  {p}
                </button>
              ))}
            </div>

            <BigButton
              variant="primary"
              loading={topUpMutation.isPending}
              onClick={() => topUpMutation.mutate()}
            >
              Recharger {formatFcfa(selectedAmount)} ({provider})
            </BigButton>

            {feedback && (
              <p className="rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-brand-200">
                {feedback}
              </p>
            )}
          </div>
        </Card>

        <Card padding="lg" className="space-y-3">
          <h2 className="text-base font-extrabold text-ink-950">Derniers mouvements</h2>
          {movements.length === 0 ? (
            <p className="py-6 text-sm text-ink-500">Aucun mouvement enregistré pour l&apos;instant.</p>
          ) : (
            <div className="divide-y divide-surface-border">
              {movements.map((m) => (
                <div key={m.id} className="flex items-center justify-between py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-muted text-ink-950">
                      {m.amountFcfa > 0 ? (
                        <ArrowDownLeft className="h-4 w-4 text-status-success-fg" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4 text-ink-500" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-ink-950">{m.label}</p>
                      <p className="text-xs text-ink-500">
                        {new Date(m.createdAt).toLocaleString('fr-CI', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                  <PriceTag
                    amountFcfa={m.amountFcfa}
                    showSign
                    size="md"
                    className={m.amountFcfa > 0 ? 'text-status-success-fg' : 'text-ink-950'}
                  />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </ClientWebShell>
  );
}

export default function ClientWalletPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/portefeuille">
      <ClientWalletContent />
    </ClientAuthGate>
  );
}
