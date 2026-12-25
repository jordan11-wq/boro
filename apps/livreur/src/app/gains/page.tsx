'use client';

import {
  DEFAULT_VEHICLE_TYPES,
  computeDailySubscriptionComparison,
  formatFcfa,
} from '@boro/core';
import type { BoroSupabaseDataClient } from '@boro/core/data';
import { BigButton, Card, PriceTag, StatusBadge, WeeklyBarChart } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDownLeft, ArrowUpRight, Banknote, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

const PAYOUT_PRESETS = [1000, 5000, 10000, 15000] as const;

const WEEKLY_DATA = [
  { label: 'Lun', amountFcfa: 15200 },
  { label: 'Mar', amountFcfa: 24800 },
  { label: 'Mer', amountFcfa: 13400 },
  { label: 'Jeu', amountFcfa: 20500 },
  { label: 'Ven', amountFcfa: 28900, highlight: true },
  { label: 'Sam', amountFcfa: 18400 },
  { label: 'Dim', amountFcfa: 21600 },
];

export default function DriverEarningsPage() {
  const data = useDriverData();
  const queryClient = useQueryClient();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);

  const [payoutAmount, setPayoutAmount] = useState<number>(10000);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [localSubActive, setLocalSubActive] = useState(false);

  const { data: driver } = useQuery({
    queryKey: ['driver', activeDriverId],
    queryFn: () => data.drivers.getDriver(activeDriverId),
  });

  const { data: wallet } = useQuery({
    queryKey: ['wallet', activeDriverId],
    queryFn: () => data.wallet.getWallet(activeDriverId),
  });

  const { data: driverOrders = [] } = useQuery({
    queryKey: ['driver-orders', activeDriverId],
    queryFn: () => data.orders.listOrders({ driverId: activeDriverId }),
    enabled: Boolean(activeDriverId),
  });

  const vehicleCode = driver?.vehicleType ?? 'moto';
  const dailySubFeeFcfa = DEFAULT_VEHICLE_TYPES[vehicleCode]?.dailySubscriptionFcfa ?? 1000;

  const { data: serverComparison } = useQuery({
    queryKey: ['driver-daily-comparison', activeDriverId],
    queryFn: async () => {
      const sb = (data as Partial<BoroSupabaseDataClient>)?.supabase as
        | { rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: Record<string, unknown> | null }> }
        | undefined;
      if (!sb || !activeDriverId) return null;
      const { data: res } = await sb.rpc('get_driver_daily_commission_comparison', {
        p_driver_id: activeDriverId,
      });
      if (!res) return null;
      return {
        hasSubscription: Boolean(res.hasSubscription),
        subscriptionFeeFcfa: Number(res.subscriptionFeeFcfa ?? dailySubFeeFcfa),
        commissionTotalFcfa: Number(
          res.hasSubscription ? res.theoreticalCommissionFcfa : res.actualCommissionPaidFcfa,
        ),
        message: String(res.message ?? ''),
      };
    },
    enabled: Boolean(activeDriverId),
  });

  const activateSubMutation = useMutation({
    mutationFn: async () => {
      const sb = (data as Partial<BoroSupabaseDataClient>)?.supabase as
        | {
            rpc: (
              fn: string,
              args: Record<string, unknown>,
            ) => Promise<{ data: Record<string, unknown> | null; error: { message: string } | null }>;
          }
        | undefined;
      if (sb) {
        const { error } = await sb.rpc('activate_daily_subscription', {
          p_driver_id: activeDriverId,
        });
        if (error) throw new Error(error.message);
      } else {
        const currentBal = wallet?.balanceFcfa ?? driver?.walletBalanceFcfa ?? 0;
        if (currentBal < dailySubFeeFcfa) {
          throw new Error(
            `Solde insuffisant (${formatFcfa(currentBal)}) pour l’abonnement journalier (${formatFcfa(dailySubFeeFcfa)}).`,
          );
        }
        setLocalSubActive(true);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wallet', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-daily-comparison', activeDriverId] });
      setFeedback(
        `Abonnement journalier activé (${formatFcfa(dailySubFeeFcfa)}) : 0 % de commission jusqu’à 23 h 59 !`,
      );
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Activation impossible.');
    },
  });

  const payoutMutation = useMutation({
    mutationFn: () => data.wallet.requestPayout(activeDriverId, payoutAmount),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['wallet', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver', activeDriverId] });
      setFeedback(
        `Retrait de ${formatFcfa(payoutAmount)} envoyé vers ${driver?.momoOperator ?? 'Wave'}.`,
      );
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Retrait impossible.');
    },
  });

  const balance = wallet?.balanceFcfa ?? driver?.walletBalanceFcfa ?? 34200;
  const codDebt = wallet?.codDebtFcfa ?? driver?.codDebtFcfa ?? 0;
  const codLimit = wallet?.codLimitFcfa ?? driver?.codLimitFcfa ?? 50000;
  const movements = wallet?.movements ?? [];

  const todayDelivered = driverOrders.filter((o) => o.status === 'livre');
  const todayCommissionTotal = todayDelivered.reduce((sum, o) => sum + o.commissionFcfa, 0);
  const hasSubscription = serverComparison?.hasSubscription ?? localSubActive;
  const eveningComparison = computeDailySubscriptionComparison({
    hasSubscription,
    subscriptionFeeFcfa: serverComparison?.subscriptionFeeFcfa ?? dailySubFeeFcfa,
    commissionTotalFcfa: serverComparison?.commissionTotalFcfa ?? todayCommissionTotal,
  });

  return (
    <DriverWebShell
      active="gains"
      pageTitle="Mes gains & retraits"
      pageSubtitle="Retrait quotidien vers Wave, Orange Money, MTN MoMo ou Moov Money."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[380px_1fr]">
        <div className="space-y-4">
          <Card padding="lg" className="space-y-4 border-ink-950 bg-ink-950 text-white">
            <div className="flex items-center justify-between">
              <span className="text-sm text-ink-200">Portefeuille disponible</span>
              <StatusBadge label="Retrait quotidien" tone="success" showDot={false} />
            </div>
            <p className="text-4xl font-extrabold tabular-nums">{formatFcfa(balance)}</p>
            <p className="text-xs text-ink-400">
              Retrait minimum : 1 000 FCFA · Blocage réception courses si solde &lt; -2 000 FCFA
              (commissions cash).
            </p>
            {balance < -2000 && (
              <p className="rounded-xl bg-status-danger-bg px-3 py-2 text-xs font-bold text-status-danger-fg">
                Votre portefeuille est sous -2 000 FCFA. Rechargez via Mobile Money pour recevoir de
                nouvelles courses.
              </p>
            )}

            <div className="grid grid-cols-4 gap-2">
              {PAYOUT_PRESETS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setPayoutAmount(amount)}
                  className={
                    payoutAmount === amount
                      ? 'rounded-xl bg-brand-500 py-2 text-xs font-bold text-white tabular-nums'
                      : 'rounded-xl bg-white/10 py-2 text-xs font-semibold text-white/80 tabular-nums hover:bg-white/20'
                  }
                >
                  {formatFcfa(amount)}
                </button>
              ))}
            </div>

            <BigButton
              variant="primary"
              loading={payoutMutation.isPending}
              onClick={() => payoutMutation.mutate()}
            >
              Retirer {formatFcfa(payoutAmount)} ({driver?.momoOperator ?? 'Wave'})
            </BigButton>

            {feedback && (
              <p className="rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-brand-200">
                {feedback}
              </p>
            )}
          </Card>

          <Card padding="lg" className="space-y-3 border-brand-200 bg-white">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-500" />
                <h2 className="text-sm font-extrabold text-ink-950">Mode de commission du jour</h2>
              </div>
              <StatusBadge
                label={hasSubscription ? 'Abonnement 0 % actif' : 'Mode commission'}
                tone={hasSubscription ? 'success' : 'info'}
                showDot={false}
              />
            </div>

            <p className="text-xs leading-relaxed text-ink-600">
              Choisissez chaque jour entre la commission par course (≤ 15 %) ou l’
              <strong>abonnement journalier ({formatFcfa(dailySubFeeFcfa)})</strong> pour rouler à{' '}
              <strong>0 % de commission</strong> de 0 h à 23 h 59 (débité du portefeuille, non
              remboursable).
            </p>

            {!hasSubscription && (
              <BigButton
                variant="secondary"
                loading={activateSubMutation.isPending}
                disabled={balance < dailySubFeeFcfa}
                onClick={() => activateSubMutation.mutate()}
              >
                Activer l’abonnement jour · {formatFcfa(dailySubFeeFcfa)} (0 % com.)
              </BigButton>
            )}

            <div className="rounded-xl bg-surface-muted px-3.5 py-2.5 text-xs font-semibold text-ink-800">
              <p className="text-[11px] font-extrabold uppercase tracking-wide text-brand-600">
                Comparateur du soir
              </p>
              <p className="mt-1">{serverComparison?.message || eveningComparison.message}</p>
            </div>
          </Card>

          <Link href="/encaissements" className="block">
            <Card padding="md" className="flex items-center justify-between border-brand-200 bg-brand-50">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-squircle bg-brand-500 text-white">
                  <Banknote className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-ink-950">Encaissements à reverser</p>
                  <p className="text-xs text-ink-700 tabular-nums">
                    {formatFcfa(codDebt)} sur plafond {formatFcfa(codLimit)}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-brand-600">Voir ›</span>
            </Card>
          </Link>
        </div>

        <div className="space-y-5">
          <Card padding="lg" className="space-y-4">
            <h2 className="text-base font-extrabold text-ink-950">Progression de la semaine</h2>
            <WeeklyBarChart data={WEEKLY_DATA} />
          </Card>

          <Card padding="lg" className="space-y-2">
            <h2 className="text-base font-extrabold text-ink-950">Mouvements récents</h2>
            {movements.length === 0 ? (
              <p className="py-4 text-sm text-ink-500">Aucun mouvement enregistré.</p>
            ) : (
              <div className="divide-y divide-surface-border">
                {movements.map((m) => (
                  <div key={m.id} className="flex items-center justify-between py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-surface-muted">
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
                      size="sm"
                      className={m.amountFcfa > 0 ? 'text-status-success-fg' : 'text-ink-950'}
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DriverWebShell>
  );
}
