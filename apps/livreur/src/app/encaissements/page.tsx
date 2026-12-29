'use client';

import { formatFcfa } from '@boro/core';
import { BigButton, Card, PriceTag, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

export default function DriverCodPage() {
  const data = useDriverData();
  const queryClient = useQueryClient();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);
  const [message, setMessage] = useState<string | null>(null);

  const { data: wallet } = useQuery({
    queryKey: ['wallet', activeDriverId],
    queryFn: () => data.wallet.getWallet(activeDriverId),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['driver-orders', activeDriverId],
    queryFn: () => data.orders.listOrders({ driverId: activeDriverId }),
  });

  const settleMutation = useMutation({
    mutationFn: (amount: number) => data.wallet.settleCodDebt(activeDriverId, amount),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wallet', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver', activeDriverId] });
      setMessage('Reversement COD enregistré via Wave ! Votre plafond est libéré.');
    },
  });

  const codDebt = wallet?.codDebtFcfa ?? 0;
  const codLimit = wallet?.codLimitFcfa ?? 50000;
  const pct = codLimit > 0 ? Math.min(100, Math.round((codDebt / codLimit) * 100)) : 0;
  const codOrders = orders.filter((o) => o.codAmountFcfa > 0);

  return (
    <DriverWebShell
      active="encaissements"
      pageTitle="Encaissements dus (COD)"
      pageSubtitle="Les montants encaissés pour les vendeurs sont suivis séparément, ajoutés à votre solde dû à FastLivrô, puis reversés au vendeur (moins frais d'encaissement) le jour même ou à J+1."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card variant="elevated" padding="lg" className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-500">Argent dû à FastLivrô</span>
            <StatusBadge
              label={codDebt > 0 ? "À reverser aujourd'hui" : 'Solde à jour'}
              tone={codDebt > 0 ? 'warning' : 'success'}
            />
          </div>
          <PriceTag amountFcfa={codDebt} size="xl" accent />
          <div className="space-y-1.5 pt-1">
            <div className="flex justify-between text-xs font-semibold text-ink-500">
              <span>Plafond autorisé</span>
              <span className="tabular-nums">
                {formatFcfa(codDebt)} / {formatFcfa(codLimit)}
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-muted">
              <div
                className="h-full rounded-full bg-brand-500 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>

          {message && (
            <p className="rounded-xl bg-status-success-bg px-3.5 py-2.5 text-xs font-semibold text-status-success-fg">
              {message}
            </p>
          )}

          <div className="pt-2">
            <BigButton
              variant="primary"
              disabled={codDebt === 0}
              loading={settleMutation.isPending}
              onClick={() => settleMutation.mutate(codDebt)}
            >
              {codDebt > 0 ? `Reverser ${formatFcfa(codDebt)} par Wave` : 'Aucun montant à reverser'}
            </BigButton>
          </div>
        </Card>

        <Card padding="lg" className="space-y-3">
          <h2 className="text-base font-extrabold text-ink-950">Détail par course COD</h2>
          {codOrders.length === 0 ? (
            <p className="text-sm text-ink-500">Aucune course avec encaissement enregistrée.</p>
          ) : (
            <div className="space-y-2.5">
              {codOrders.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-2xl border border-surface-border bg-surface-subtle p-4"
                >
                  <div>
                    <p className="text-sm font-extrabold text-ink-950">Course #{item.publicRef}</p>
                    <p className="text-xs text-ink-500">
                      {item.dropoff.contactName} · {item.dropoff.commune}
                    </p>
                  </div>
                  <PriceTag amountFcfa={item.codAmountFcfa} size="md" />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </DriverWebShell>
  );
}
