'use client';

import { VEHICLE_META, formatFcfa, isTerminalOrderStatus } from '@boro/core';
import {
  Button,
  Card,
  Countdown,
  EmptyState,
  MapView,
  PriceTag,
  StatusBadge,
  WeeklyBarChart,
} from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowRight, Banknote, Package, Power, RefreshCw, Star, Zap } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { useDriverSession } from '@/components/DriverAuthGate';
import { useLiveDriverGps } from '@/hooks/useLiveDriverGps';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

const DAY_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;

export function DriverCockpit() {
  const router = useRouter();
  const data = useDriverData();
  const queryClient = useQueryClient();
  const { data: session } = useDriverSession();
  const storeDriverId = useDriverStore((s) => s.activeDriverId);
  const activeDriverId = session?.user.id ?? storeDriverId;

  const [secondsLeft, setSecondsLeft] = useState(20);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: driver } = useQuery({
    queryKey: ['driver', activeDriverId],
    queryFn: () => data.drivers.getDriver(activeDriverId),
    enabled: Boolean(activeDriverId),
  });

  const { data: offers = [], refetch: refetchOffers } = useQuery({
    queryKey: ['driver-offers', activeDriverId],
    queryFn: () => data.drivers.listPendingOffers(activeDriverId),
    enabled: Boolean(activeDriverId),
  });

  const { data: driverOrders = [] } = useQuery({
    queryKey: ['driver-orders', activeDriverId],
    queryFn: () => data.orders.listOrders({ driverId: activeDriverId }),
    enabled: Boolean(activeDriverId),
  });

  const { data: wallet } = useQuery({
    queryKey: ['wallet', activeDriverId],
    queryFn: () => data.wallet.getWallet(activeDriverId),
    enabled: Boolean(activeDriverId),
  });

  const walletBalanceFcfa = wallet?.balanceFcfa ?? driver?.walletBalanceFcfa ?? 0;
  const isBlockedLowBalance = walletBalanceFcfa < -2000;

  const currentOffer = offers[0];
  const activeOrder = driverOrders.find((o) => !isTerminalOrderStatus(o.status));
  const completedOrders = driverOrders.filter((o) => o.status === 'livre');
  const todayEarnings = completedOrders.reduce((sum, o) => sum + o.driverEarningFcfa, 0);

  const weeklyData = useMemo(() => {
    const today = new Date();
    const buckets: Array<{ key: string; label: string; amountFcfa: number }> = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      const key = d.toISOString().slice(0, 10);
      buckets.push({ key, label: DAY_LABELS[d.getDay()] ?? 'Jour', amountFcfa: 0 });
    }
    const byKey = new Map(buckets.map((b) => [b.key, b]));
    for (const order of completedOrders) {
      const key = (order.deliveredAt ?? order.createdAt).slice(0, 10);
      const bucket = byKey.get(key);
      if (bucket) {
        bucket.amountFcfa += order.driverEarningFcfa;
      }
    }
    const maxAmount = Math.max(...buckets.map((b) => b.amountFcfa));
    return buckets.map((b) => ({
      label: b.label,
      amountFcfa: b.amountFcfa,
      highlight: maxAmount > 0 && b.amountFcfa === maxAmount,
    }));
  }, [completedOrders]);

  const weeklyTotalFcfa = useMemo(
    () => weeklyData.reduce((sum, d) => sum + d.amountFcfa, 0),
    [weeklyData],
  );

  const currentOfferId = currentOffer?.id;
  useEffect(() => {
    setSecondsLeft(20);
    if (!currentOfferId) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [currentOfferId]);

  const setOnlineMutation = useMutation({
    mutationFn: (online: boolean) => data.drivers.setOnline(activeDriverId, online),
    onSuccess: () => {
      setFeedback(null);
      void queryClient.invalidateQueries({ queryKey: ['driver', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-offers', activeDriverId] });
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Impossible de passer En ligne.');
    },
  });

  const respondMutation = useMutation({
    mutationFn: ({ offerId, decision }: { offerId: string; decision: 'accept' | 'refuse' }) =>
      data.drivers.respondOffer(offerId, decision),
    onSuccess: (res, vars) => {
      void queryClient.invalidateQueries({ queryKey: ['driver-offers', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-orders', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      if (vars.decision === 'accept') {
        router.push(`/course?id=${res.order.publicRef}`);
      } else {
        setFeedback(`Offre #${res.order.publicRef} refusée. Passage à la suivante.`);
      }
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Action impossible sur cette offre.');
    },
  });

  const isOnline = driver?.isOnline ?? false;
  const isValidated = driver?.status === 'valide';
  const { lastPing, gpsError } = useLiveDriverGps({
    driverId: activeDriverId,
    enabled: Boolean(activeDriverId) && isOnline && isValidated,
  });

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_48%]">
      {/* Colonne opérations & revenus */}
      <div className="space-y-5">
        {/* Bandeau 3 KPI */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card padding="md" className="space-y-1">
            <p className="text-xs font-semibold text-ink-500">Gains livrés</p>
            <PriceTag amountFcfa={todayEarnings} size="lg" />
            <p className="text-xs font-medium text-ink-500">
              {completedOrders.length} course{completedOrders.length > 1 ? 's' : ''} réglée
              {completedOrders.length > 1 ? 's' : ''}
            </p>
          </Card>

          <Card padding="md" className="space-y-1">
            <p className="text-xs font-semibold text-ink-500">Courses terminées</p>
            <p className="text-xl font-extrabold text-ink-950 tabular-nums">
              {driver?.deliveriesCount ?? completedOrders.length}
            </p>
            <p className="text-xs font-medium text-ink-500">
              Taux d&apos;acceptation : {driver?.acceptanceRate ?? 100} %
            </p>
          </Card>

          <Card padding="md" className="space-y-1">
            <p className="text-xs font-semibold text-ink-500">Note conducteur</p>
            <p className="inline-flex items-center gap-1.5 text-xl font-extrabold text-ink-950 tabular-nums">
              <span>{driver ? driver.ratingAvg.toFixed(1).replace('.', ',') : '—'}</span>
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            </p>
            <p className="text-xs font-medium text-ink-500">
              Abidjan · {driver?.commune ?? 'Zone active'}
            </p>
          </Card>
        </div>

        {/* Alerte blocage portefeuille sous -2 000 FCFA */}
        {isBlockedLowBalance && (
          <Card
            padding="md"
            className="flex flex-wrap items-center justify-between gap-3 border-status-danger-fg/30 bg-status-danger-bg text-status-danger-fg"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div className="text-xs font-semibold leading-relaxed">
                <p className="text-sm font-extrabold">
                  Réception des courses suspendue ({formatFcfa(walletBalanceFcfa)})
                </p>
                <p>
                  Votre solde est passé sous le seuil de -2 000 FCFA suite aux commissions sur
                  courses en espèces. Rechargez votre portefeuille via Mobile Money pour recevoir de
                  nouvelles courses.
                </p>
              </div>
            </div>
            <Link
              href="/gains"
              className="rounded-xl bg-status-danger-fg px-4 py-2 text-xs font-extrabold text-white"
            >
              Recharger
            </Link>
          </Card>
        )}

        {/* Bandeau course déjà en cours */}
        {activeOrder && (
          <Link href={`/course?id=${activeOrder.publicRef}`} className="block">
            <Card
              padding="md"
              className="flex items-center justify-between gap-4 border-brand-300 bg-brand-50/70 transition-colors hover:bg-brand-50"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-squircle bg-brand-500 text-white">
                  <Zap className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-extrabold text-ink-950">
                      Course en cours #{activeOrder.publicRef}
                    </p>
                    <StatusBadge status={activeOrder.status} />
                  </div>
                  <p className="truncate text-xs font-semibold text-ink-700">
                    {activeOrder.pickup.commune} → {activeOrder.dropoff.commune} · Gain net{' '}
                    {formatFcfa(activeOrder.driverEarningFcfa)}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-brand-600" />
            </Card>
          </Link>
        )}

        {/* Carte offre de course en direct avec compte à rebours réel 20 s */}
        {!isValidated ? (
          <Card variant="elevated" padding="lg" className="space-y-4">
            <StatusBadge
              label={driver?.status === 'refuse' ? 'Dossier refusé' : 'Compte en attente KYC'}
              tone={driver?.status === 'refuse' ? 'danger' : 'warning'}
            />
            <h2 className="text-xl font-extrabold text-ink-950">
              Validation requise avant de recevoir des courses
            </h2>
            <p className="text-sm text-ink-500">
              {driver?.rejectionReason
                ? `Motif du bureau d'Abidjan : ${driver.rejectionReason}`
                : 'Votre dossier est en cours de vérification par notre équipe.'}
            </p>
            <Link href="/attente" className="inline-block">
              <Button variant="primary">Voir le statut de mon dossier</Button>
            </Link>
          </Card>
        ) : !isOnline ? (
          <Card variant="elevated" padding="lg" className="space-y-4 text-center">
            <h2 className="text-xl font-extrabold text-ink-950">Vous êtes actuellement Hors ligne</h2>
            <p className="text-sm text-ink-500">
              Passez En ligne pour recevoir instantanément les propositions de livraison proches de{' '}
              {driver?.commune ?? 'Marcory'}.
            </p>
            <div className="flex justify-center">
              <Button
                variant="primary"
                size="lg"
                leftIcon={<Power className="h-4 w-4" />}
                onClick={() => setOnlineMutation.mutate(true)}
              >
                Passer En ligne maintenant
              </Button>
            </div>
          </Card>
        ) : currentOffer ? (
          <Card variant="elevated" padding="lg" className="space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-surface-border pb-4">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink-500">
                  Offre de course en direct · Vague {currentOffer.wave}
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-ink-950">
                  Nouvelle course disponible #{currentOffer.order.publicRef}
                </h2>
              </div>
              <Countdown seconds={secondsLeft} totalSeconds={20} size={64} />
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                Votre gain net livreur
              </p>
              <p className="text-3xl font-extrabold tracking-tight text-ink-950 tabular-nums">
                {formatFcfa(currentOffer.order.driverEarningFcfa, { showSign: true })}{' '}
                <span className="text-2xl font-extrabold text-brand-500">net</span>
              </p>
              <p className="mt-0.5 text-xs font-medium text-ink-500">
                Prix client {formatFcfa(currentOffer.order.priceFcfa)} · Commission{' '}
                {formatFcfa(currentOffer.order.commissionFcfa)}
                {currentOffer.order.priceBreakdown?.priorityFeeFcfa
                  ? ` · Dont +${formatFcfa(currentOffer.order.priceBreakdown.priorityFeeFcfa)} priorité (100 % vous)`
                  : ''}
              </p>
            </div>

            <div className="relative space-y-2.5 pl-6">
              <div
                aria-hidden="true"
                className="absolute left-[7px] top-3 bottom-3 border-l-2 border-dashed border-ink-200"
              />
              <div className="relative">
                <span className="absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-brand-500 bg-brand-500" />
                <p className="text-sm font-bold text-ink-950">
                  {currentOffer.order.pickup.commune} · {currentOffer.order.pickup.landmarkText}
                </p>
              </div>
              <div className="relative">
                <span className="absolute -left-6 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-brand-500 bg-surface" />
                <p className="text-sm font-bold text-ink-950">
                  {currentOffer.order.dropoff.commune} · {currentOffer.order.dropoff.landmarkText}
                </p>
              </div>
              <p className="text-xs font-semibold text-ink-500 tabular-nums">
                {(currentOffer.order.distanceMeters / 1000).toFixed(1).replace('.', ',')} km · Est.{' '}
                {Math.max(8, Math.round(currentOffer.order.durationSeconds / 60))} min · À{' '}
                {(currentOffer.pickupDistanceMeters / 1000).toFixed(1).replace('.', ',')} km du
                ramassage
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-ink-700">
                <Banknote className="h-3.5 w-3.5 text-brand-500" />
                <span>
                  Encaissement sur place :{' '}
                  <strong className="text-ink-950 tabular-nums">
                    {formatFcfa(currentOffer.order.codAmountFcfa)}
                  </strong>
                </span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-xl border border-surface-border bg-surface-subtle px-3 py-2 text-xs font-semibold text-ink-700">
                <Package className="h-3.5 w-3.5 text-ink-700" />
                <span>
                  {currentOffer.order.category} · {VEHICLE_META[currentOffer.order.vehicleType].label}
                </span>
              </span>
            </div>

            {secondsLeft === 0 && (
              <p className="rounded-xl bg-status-warning-bg px-3 py-2 text-xs font-semibold text-status-warning-fg">
                Temps écoulé pour cette vague — cliquez sur Actualiser ou acceptez la course suivante.
              </p>
            )}

            <div className="grid grid-cols-2 gap-3 pt-1">
              <Button
                variant="dark"
                size="lg"
                className="rounded-2xl"
                disabled={respondMutation.isPending}
                onClick={() =>
                  respondMutation.mutate({ offerId: currentOffer.id, decision: 'refuse' })
                }
              >
                Refuser
              </Button>
              <Button
                variant="primary"
                size="lg"
                className="w-full rounded-2xl"
                disabled={respondMutation.isPending}
                rightIcon={<ArrowRight className="h-4 w-4" />}
                onClick={() =>
                  respondMutation.mutate({ offerId: currentOffer.id, decision: 'accept' })
                }
              >
                Accepter la course
              </Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="Aucune course en attente pour l'instant"
            description="Vous êtes En ligne. Dès qu'une nouvelle commande est créée autour d'Abidjan, elle sonne ici instantanément."
            action={
              <Button
                variant="secondary"
                leftIcon={<RefreshCw className="h-4 w-4" />}
                onClick={() => void refetchOffers()}
              >
                Actualiser les offres
              </Button>
            }
          />
        )}

        {feedback && (
          <p className="rounded-xl bg-brand-50 px-4 py-2.5 text-xs font-semibold text-brand-700">
            {feedback}
          </p>
        )}

        {/* Graphique revenus hebdomadaires */}
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-ink-950">Revenus hebdomadaires</p>
              <p className="mt-0.5 text-xl font-extrabold text-ink-950 tabular-nums">
                {formatFcfa(weeklyTotalFcfa)}{' '}
                <span className="text-sm font-medium text-ink-500">7 derniers jours</span>
              </p>
            </div>
            <span className="rounded-xl border border-surface-border bg-surface-subtle px-3 py-1.5 text-xs font-semibold text-ink-700">
              7 derniers jours
            </span>
          </div>
          <WeeklyBarChart data={weeklyData} />
        </Card>
      </div>

      {/* Colonne droite : Grande carte des zones de demande d'Abidjan */}
      <div className="flex flex-col xl:sticky xl:top-20 xl:self-start">
        <MapView
          mode="heatmap"
          pickupPoint={currentOffer?.order.pickup.point}
          dropoffPoint={currentOffer?.order.dropoff.point}
          driverPoint={
            lastPing ? { lat: lastPing.lat, lng: lastPing.lng } : driver?.location
          }
          pickupLabel={currentOffer?.order.pickup.commune ?? 'Marcory'}
          dropoffLabel={currentOffer?.order.dropoff.commune ?? 'Cocody'}
          trafficBadge={
            gpsError
              ? gpsError
              : lastPing
                ? `GPS en direct · ±${lastPing.accuracyMeters} m`
                : isOnline
                  ? 'GPS en cours d’acquisition…'
                  : 'GPS en pause (Hors ligne)'
          }
          heightClassName="h-[380px] xl:h-[calc(100vh-112px)] xl:min-h-[540px]"
        />
      </div>
    </div>
  );
}
