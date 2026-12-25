'use client';

import { VEHICLE_META, formatFcfa } from '@boro/core';
import { BigButton, Card, Countdown, EmptyState, MotoIcon, PriceTag, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, MapPin, Navigation, Package } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

function OfferContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const offerIdParam = searchParams.get('id');
  const data = useDriverData();
  const queryClient = useQueryClient();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);

  const [secondsLeft, setSecondsLeft] = useState(20);
  const [error, setError] = useState<string | null>(null);

  const { data: offers = [], isLoading } = useQuery({
    queryKey: ['driver-offers', activeDriverId],
    queryFn: () => data.drivers.listPendingOffers(activeDriverId),
  });

  const offer = offers.find((o) => o.id === offerIdParam) ?? offers[0];

  const activeOfferId = offer?.id;
  useEffect(() => {
    setSecondsLeft(20);
    if (!activeOfferId) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeOfferId]);

  const respondMutation = useMutation({
    mutationFn: (decision: 'accept' | 'refuse') => {
      if (!offer) throw new Error('Aucune proposition active.');
      return data.drivers.respondOffer(offer.id, decision);
    },
    onSuccess: (res, decision) => {
      void queryClient.invalidateQueries({ queryKey: ['driver-offers', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-orders', activeDriverId] });
      if (decision === 'accept') {
        router.push(`/course?id=${res.order.publicRef}`);
      } else {
        router.push('/');
      }
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Action refusée.');
    },
  });

  if (isLoading) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center bg-ink-950 p-6 text-white">
        <p className="text-sm text-ink-400">Recherche des courses proches…</p>
      </main>
    );
  }

  if (!offer) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center bg-ink-950 p-6">
        <EmptyState
          icon={<Package className="h-7 w-7" />}
          title="Plus aucune offre en attente"
          description="Retournez au cockpit pour rester En ligne et recevoir les prochaines propositions."
          action={
            <Link href="/">
              <BigButton variant="primary" fullWidth={false} className="px-6">
                Retour au cockpit
              </BigButton>
            </Link>
          }
        />
      </main>
    );
  }

  const order = offer.order;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-between bg-ink-950 px-4 py-6 text-white">
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <StatusBadge label={`Nouvelle course · Vague ${offer.wave}`} tone="warning" />
            <p className="mt-1.5 text-xs font-semibold text-ink-400">
              Course #{order.publicRef}
            </p>
          </div>
          <div className="rounded-full bg-surface p-1.5">
            <Countdown seconds={secondsLeft} totalSeconds={20} size={74} />
          </div>
        </div>

        <div className="space-y-4 rounded-sheet bg-surface p-5 text-ink-950 shadow-elevated">
          <div className="flex items-end justify-between border-b border-surface-border pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-600">
                Votre gain net livreur
              </p>
              <PriceTag amountFcfa={order.driverEarningFcfa} size="xl" accent />
              {order.priceBreakdown?.priorityFeeFcfa ? (
                <p className="mt-0.5 text-[11px] font-bold text-status-success-fg">
                  Dont +{formatFcfa(order.priceBreakdown.priorityFeeFcfa)} priorité (100 % livreur)
                </p>
              ) : null}
            </div>
            <div className="text-right">
              <span className="inline-flex items-center gap-1 rounded-pill bg-ink-950 px-3 py-1 text-xs font-bold text-white">
                <MotoIcon className="h-3.5 w-3.5 text-brand-400" />
                {VEHICLE_META[order.vehicleType].label}
              </span>
              <p className="mt-1 text-xs font-semibold text-ink-500 tabular-nums">
                Client {formatFcfa(order.priceFcfa)} · Com. {formatFcfa(order.commissionFcfa)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl bg-surface-muted p-3">
              <p className="text-xs text-ink-500">Jusqu&apos;au ramassage</p>
              <p className="text-lg font-extrabold text-ink-950 tabular-nums">
                {(offer.pickupDistanceMeters / 1000).toFixed(1).replace('.', ',')} km
              </p>
            </div>
            <div className="rounded-2xl bg-surface-muted p-3">
              <p className="text-xs text-ink-500">Trajet total</p>
              <p className="text-lg font-extrabold text-ink-950 tabular-nums">
                {(order.distanceMeters / 1000).toFixed(1).replace('.', ',')} km ·{' '}
                {Math.max(8, Math.round(order.durationSeconds / 60))} min
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-1">
            <div className="flex items-start gap-2.5">
              <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-ink-950" />
              <div>
                <p className="text-xs text-ink-500">Ramassage · {order.pickup.commune}</p>
                <p className="text-sm font-bold text-ink-950">{order.pickup.landmarkText}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
              <div>
                <p className="text-xs text-ink-500">Livraison · {order.dropoff.commune}</p>
                <p className="text-sm font-bold text-ink-950">{order.dropoff.landmarkText}</p>
              </div>
            </div>
          </div>

          <Card variant="muted" padding="sm" className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-bold text-ink-950">
              <Banknote className="h-4 w-4 text-brand-500" />
              À encaisser à la livraison
            </span>
            <PriceTag amountFcfa={order.codAmountFcfa} size="sm" />
          </Card>

          {error && (
            <p
              role="alert"
              className="rounded-xl bg-status-danger-bg px-3 py-2 text-xs font-semibold text-status-danger-fg"
            >
              {error}
            </p>
          )}
        </div>
      </div>

      <footer className="space-y-3 pt-5">
        <BigButton
          variant="primary"
          loading={respondMutation.isPending}
          onClick={() => respondMutation.mutate('accept')}
        >
          Accepter la course
        </BigButton>
        <BigButton
          variant="outline"
          disabled={respondMutation.isPending}
          onClick={() => respondMutation.mutate('refuse')}
          className="border-ink-700 bg-ink-900 text-white hover:bg-ink-700"
        >
          Refuser
        </BigButton>
      </footer>
    </main>
  );
}

export default function DriverOfferPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <OfferContent />
    </Suspense>
  );
}
