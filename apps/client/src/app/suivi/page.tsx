'use client';

import { ORDER_STATUS_LABELS, type OrderStatus } from '@boro/core';
import { Card, Logo, MapView, StatusBadge, StatusTimeline, type TimelineStep } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { ShieldCheck } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

import { useClientData } from '@/providers/ClientProviders';

const PUBLIC_FLOW: readonly OrderStatus[] = ['colis_recupere', 'en_route', 'livre'];

function PublicTrackingContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('t')?.trim() ?? '';
  const data = useClientData();

  const [liveTick, setLiveTick] = useState(0);

  const { data: order, isLoading } = useQuery({
    queryKey: ['public-tracking', token],
    queryFn: () => data.orders.getOrderByTrackingToken(token),
    enabled: Boolean(token),
    refetchInterval: 2500,
  });

  useEffect(() => {
    const timer = setInterval(() => setLiveTick((t) => t + 1), 2500);
    return () => clearInterval(timer);
  }, []);

  const liveDriverPoint = useMemo(() => {
    if (!order || !order.driverId) return undefined;
    const progress =
      order.status === 'livre'
        ? 1
        : order.status === 'en_route'
          ? Math.min(0.92, 0.5 + (liveTick % 10) * 0.04)
          : 0.25;
    return {
      lat: order.pickup.point.lat + (order.dropoff.point.lat - order.pickup.point.lat) * progress,
      lng: order.pickup.point.lng + (order.dropoff.point.lng - order.pickup.point.lng) * progress,
    };
  }, [order, liveTick]);

  // Règle ARTCI : prénom et plaque uniquement, jamais de numéro privé
  const driverFirstName = order?.driverName ? order.driverName.split(/\s+/)[0] : 'Livreur FastLivrô';
  const currentIdx = order ? PUBLIC_FLOW.indexOf(order.status) : 1;

  const steps: TimelineStep[] = PUBLIC_FLOW.map((status, idx) => {
    const ev = order?.events.find((e) => e.status === status);
    const state: TimelineStep['state'] =
      order?.status === 'livre' || (currentIdx >= 0 && idx < currentIdx)
        ? 'done'
        : idx === currentIdx
          ? 'current'
          : 'upcoming';

    return {
      id: status,
      label: ORDER_STATUS_LABELS[status],
      subtitle:
        status === 'colis_recupere'
          ? (order?.pickup.commune ?? 'Marcory')
          : status === 'livre'
            ? (order?.dropoff.commune ?? 'Cocody')
            : 'Suivi GPS en direct',
      timestamp: ev
        ? new Date(ev.createdAt).toLocaleTimeString('fr-CI', { hour: '2-digit', minute: '2-digit' })
        : undefined,
      state,
    };
  });

  if (!token || (!isLoading && !order)) {
    return (
      <div className="flex min-h-screen flex-col bg-surface-muted">
        <header className="border-b border-surface-border bg-surface px-4 py-3.5 sm:px-6">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between">
            <Logo size="md" subtitle="Suivi public" />
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center p-6">
          <Card variant="elevated" padding="lg" className="w-full max-w-md space-y-3 text-center">
            <h1 className="text-xl font-extrabold text-ink-950">
              {token ? 'Livraison introuvable' : 'Lien de suivi requis'}
            </h1>
            <p className="text-sm text-ink-500">
              {token
                ? 'Ce lien de suivi est invalide ou la course n’est plus accessible.'
                : 'Ouvrez le lien de suivi complet partagé par WhatsApp ou SMS pour suivre votre colis en direct.'}
            </p>
          </Card>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-muted">
      <header className="border-b border-surface-border bg-surface px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between">
          <Logo size="md" subtitle="Suivi public" />
          <StatusBadge status={order?.status ?? 'en_route'} />
        </div>
      </header>

      <main className="grid flex-1 grid-cols-1 lg:grid-cols-[440px_1fr]">
        <section className="order-2 space-y-5 border-r border-surface-border bg-surface p-6 lg:order-1">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-ink-500">Votre livreur FastLivrô</p>
              <h1 className="text-xl font-extrabold text-ink-950">
                {driverFirstName}
                {order?.driverPlate ? ` · ${order.driverPlate}` : ''}
              </h1>
            </div>
            <span className="rounded-pill bg-surface-muted px-3 py-1 text-xs font-bold text-ink-700 tabular-nums">
              #{order?.publicRef ?? token.slice(0, 8)}
            </span>
          </div>

          <Card variant="muted" padding="md">
            <StatusTimeline steps={steps} orientation="vertical" />
          </Card>

          <p className="flex items-center gap-2.5 rounded-2xl bg-status-success-bg px-4 py-3 text-xs font-medium text-status-success-fg">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>
              Préparez votre code SMS à 4 chiffres pour valider la remise. Aucun numéro privé
              n&apos;est exposé sur cette page publique.
            </span>
          </p>
        </section>

        <section className="order-1 lg:order-2">
          <MapView
            mode="route"
            showDriver={Boolean(order?.driverId)}
            pickupPoint={order?.pickup.point}
            dropoffPoint={order?.dropoff.point}
            driverPoint={liveDriverPoint}
            pickupLabel={order?.pickup.commune ?? 'Marcory Zone 4'}
            dropoffLabel={order?.dropoff.commune ?? 'Cocody Angré'}
            routeBadge={`${ORDER_STATUS_LABELS[order?.status ?? 'en_route']} · Suivi en direct`}
            trafficBadge="Position GPS mise à jour en temps réel"
            heightClassName="h-[320px] rounded-none border-0 lg:h-[calc(100vh-64px)]"
          />
        </section>
      </main>
    </div>
  );
}

export default function ClientPublicTrackingPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <PublicTrackingContent />
    </Suspense>
  );
}
