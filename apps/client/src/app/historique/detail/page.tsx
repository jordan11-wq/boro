'use client';

import { ORDER_STATUS_LABELS, VEHICLE_META } from '@boro/core';
import { BigButton, Card, MapView, PriceTag, StarRating, StatusBadge, StatusTimeline } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { Printer, RotateCcw } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';
import { useToast } from '@/providers/ToastProvider';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

function HistoryDetailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? '';
  const data = useClientData();
  const toast = useToast();
  const { data: session } = useClientSession();
  const loadFromOrder = useOrderDraftStore((s) => s.loadFromOrder);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
    enabled: Boolean(orderId),
  });

  const handleReorder = () => {
    if (!order) return;
    loadFromOrder(order);
    toast.success(
      'Trajet pré-rempli',
      `${order.pickup.commune} → ${order.dropoff.commune} prêt à être commandé.`,
    );
    router.push(session?.user ? '/accueil' : '/inscription?next=/accueil');
  };

  if (isLoading || !order) {
    return (
      <ClientWebShell active="historique" pageTitle={`Course #${orderId}`} backHref="/historique">
        <Card padding="lg">
          <p className="text-sm text-ink-500">
            {isLoading ? 'Chargement du reçu…' : 'Course introuvable.'}
          </p>
        </Card>
      </ClientWebShell>
    );
  }

  const timelineSteps = order.events.map((ev) => ({
    id: ev.id,
    label: ORDER_STATUS_LABELS[ev.status],
    subtitle: ev.note,
    timestamp: new Date(ev.createdAt).toLocaleTimeString('fr-CI', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    state: 'done' as const,
  }));

  return (
    <ClientWebShell
      active="historique"
      pageTitle={`Course #${order.publicRef}`}
      pageSubtitle="Reçu et chronologie détaillée de la livraison."
      backHref="/historique"
      rightAction={<StatusBadge status={order.status} />}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[420px_1fr]">
        <div className="space-y-4">
          <Card padding="lg" className="space-y-3">
            <p className="text-xs font-semibold text-ink-500">
              Trajet effectué · {Math.ceil(order.distanceMeters / 1000)} km ·{' '}
              {VEHICLE_META[order.vehicleType].label}
            </p>
            <p className="text-base font-extrabold text-ink-950">
              {order.pickup.commune} → {order.dropoff.commune}
            </p>
            <p className="text-xs text-ink-500">
              {order.pickup.landmarkText} → {order.dropoff.landmarkText}
            </p>
            {order.driverName && (
              <div className="flex items-center justify-between rounded-xl bg-surface-muted px-3 py-2 text-xs">
                <span className="font-bold text-ink-950">
                  Livreur : {order.driverName}
                  {order.driverPlate ? ` · ${order.driverPlate}` : ''}
                </span>
                {order.driverRating && (
                  <StarRating value={order.driverRating} variant="pill" readOnly />
                )}
              </div>
            )}
            <div className="flex items-center justify-between border-t border-surface-border pt-3">
              <span className="text-sm text-ink-500">
                Mode : {order.paymentMethod === 'especes' ? 'Espèces' : order.paymentMethod}
              </span>
              <PriceTag amountFcfa={order.priceFcfa} size="lg" />
            </div>
          </Card>

          <Card padding="lg">
            <h2 className="mb-4 text-base font-extrabold text-ink-950">Chronologie</h2>
            <StatusTimeline steps={timelineSteps} orientation="vertical" />
          </Card>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <BigButton
              variant="primary"
              leftIcon={<RotateCcw className="h-4 w-4" />}
              onClick={handleReorder}
            >
              Recommander
            </BigButton>
            <BigButton
              variant="outline"
              leftIcon={<Printer className="h-4 w-4" />}
              onClick={() => window.print()}
            >
              Imprimer reçu
            </BigButton>
          </div>
        </div>

        <MapView
          mode="route"
          pickupPoint={order.pickup.point}
          dropoffPoint={order.dropoff.point}
          pickupLabel={order.pickup.commune}
          dropoffLabel={order.dropoff.commune}
          showDriver={false}
          routeBadge={`${ORDER_STATUS_LABELS[order.status]} · ${Math.ceil(order.distanceMeters / 1000)} km`}
          heightClassName="h-[340px] lg:h-full lg:min-h-[480px]"
        />
      </div>
    </ClientWebShell>
  );
}

export default function ClientHistoryDetailPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/historique">
      <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
        <HistoryDetailContent />
      </Suspense>
    </ClientAuthGate>
  );
}
