'use client';

import {
  ORDER_STATUS_LABELS,
  formatCiPhone,
  formatFcfa,
  type OrderStatus,
} from '@boro/core';
import {
  BigButton,
  Button,
  Card,
  MapView,
  PhotoCapture,
  StatusBadge,
  StatusTimeline,
  type TimelineStep,
} from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Navigation, Phone } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import { useLiveDriverGps } from '@/hooks/useLiveDriverGps';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

const DRIVER_FLOW: readonly OrderStatus[] = [
  'livreur_trouve',
  'arrive_ramassage',
  'colis_recupere',
  'en_route',
  'livre',
];

function DriverActiveCourseContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? '';
  const data = useDriverData();
  const queryClient = useQueryClient();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);

  const [pickupPhoto, setPickupPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
    enabled: Boolean(orderId),
  });

  const isCourseLive = Boolean(
    order && order.status !== 'livre' && order.status !== 'annule' && order.status !== 'echec',
  );
  const { lastPing } = useLiveDriverGps({
    driverId: order?.driverId ?? activeDriverId,
    enabled: isCourseLive,
  });

  const transitionMutation = useMutation({
    mutationFn: ({
      toStatus,
      hasPhoto,
      note,
    }: {
      toStatus: OrderStatus;
      hasPhoto?: boolean;
      note?: string;
    }) => data.orders.transitionOrder(orderId, toStatus, 'livreur', { hasPhoto, note }),
    onSuccess: (updated) => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-orders'] });
      if (updated.status === 'en_route') {
        router.push(`/course/livraison?id=${updated.publicRef}`);
      }
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Transition refusée.');
    },
  });

  if (isLoading || !order) {
    return (
      <DriverWebShell active="course" pageTitle={`Course active #${orderId}`}>
        <Card padding="lg">
          <p className="text-sm text-ink-500">
            {isLoading ? 'Chargement de la course…' : 'Course introuvable.'}
          </p>
        </Card>
      </DriverWebShell>
    );
  }

  const isPickupPhase =
    order.status === 'livreur_trouve' || order.status === 'arrive_ramassage';
  const currentStop = isPickupPhase ? order.pickup : order.dropoff;
  const currentIdx = DRIVER_FLOW.indexOf(order.status);

  const steps: TimelineStep[] = DRIVER_FLOW.map((status, idx) => {
    const ev = order.events.find((e) => e.status === status);
    const state: TimelineStep['state'] =
      order.status === 'livre' || (currentIdx >= 0 && idx < currentIdx)
        ? 'done'
        : idx === currentIdx
          ? 'current'
          : 'upcoming';
    return {
      id: status,
      label: ORDER_STATUS_LABELS[status],
      subtitle: ev?.note ?? (status === 'colis_recupere' ? 'Photo obligatoire' : undefined),
      timestamp: ev
        ? new Date(ev.createdAt).toLocaleTimeString('fr-CI', { hour: '2-digit', minute: '2-digit' })
        : undefined,
      state,
    };
  });

  const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${currentStop.point.lat},${currentStop.point.lng}`;

  const renderNextAction = () => {
    switch (order.status) {
      case 'livreur_trouve':
        return (
          <BigButton
            variant="primary"
            loading={transitionMutation.isPending}
            onClick={() =>
              transitionMutation.mutate({
                toStatus: 'arrive_ramassage',
                note: `Arrivé chez ${order.pickup.contactName} (${order.pickup.commune})`,
              })
            }
          >
            Je suis arrivé au ramassage
          </BigButton>
        );
      case 'arrive_ramassage':
        return (
          <BigButton
            variant="primary"
            loading={transitionMutation.isPending}
            onClick={() =>
              transitionMutation.mutate({
                toStatus: 'colis_recupere',
                hasPhoto: pickupPhoto,
                note: 'Photo au ramassage enregistrée',
              })
            }
          >
            Colis récupéré (photo validée)
          </BigButton>
        );
      case 'colis_recupere':
        return (
          <BigButton
            variant="primary"
            loading={transitionMutation.isPending}
            onClick={() =>
              transitionMutation.mutate({
                toStatus: 'en_route',
                note: `En route vers ${order.dropoff.commune}`,
              })
            }
          >
            Démarrer le trajet vers {order.dropoff.commune}
          </BigButton>
        );
      case 'en_route':
        return (
          <Link href={`/course/livraison?id=${order.publicRef}`} className="block">
            <BigButton variant="primary">Arrivé → Remettre le colis (code 4 chiffres)</BigButton>
          </Link>
        );
      case 'livre':
        return (
          <Link href={`/course/fin?id=${order.publicRef}`} className="block">
            <BigButton variant="primary">Voir le récapitulatif des gains</BigButton>
          </Link>
        );
      default:
        return (
          <Link href="/" className="block">
            <BigButton variant="secondary">Retourner au cockpit</BigButton>
          </Link>
        );
    }
  };

  return (
    <DriverWebShell
      active="course"
      pageTitle={`Course active #${order.publicRef}`}
      pageSubtitle={`${order.pickup.commune} → ${order.dropoff.commune} · Gain net ${formatFcfa(order.driverEarningFcfa)}`}
      rightAction={<StatusBadge status={order.status} />}
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[440px_1fr]">
        <div className="space-y-4">
          <Card variant="elevated" padding="lg" className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-brand-500">
                Étape actuelle · {isPickupPhase ? 'Ramassage' : 'Livraison'}
              </p>
              <p className="mt-1 text-lg font-extrabold text-ink-950">
                {currentStop.contactName} · {currentStop.commune}
              </p>
              <p className="mt-0.5 text-sm text-ink-500">
                {currentStop.landmarkText} · {formatCiPhone(currentStop.contactPhone)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="block">
                <Button variant="dark" className="w-full" leftIcon={<Navigation className="h-4 w-4" />}>
                  Naviguer (Maps)
                </Button>
              </a>
              <a href={`tel:${currentStop.contactPhone}`} className="block">
                <Button variant="secondary" className="w-full" leftIcon={<Phone className="h-4 w-4" />}>
                  Appeler
                </Button>
              </a>
            </div>
          </Card>

          {order.status === 'arrive_ramassage' && (
            <PhotoCapture
              label="Photo du colis au ramassage"
              hint="Obligatoire avant de valider la récupération"
              required
              captured={pickupPhoto}
              onCapture={() => {
                setPickupPhoto((v) => !v);
                setError(null);
              }}
            />
          )}

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-status-danger-bg px-4 py-3 text-xs font-bold text-status-danger-fg"
            >
              {error}
            </p>
          )}

          <Card padding="lg">
            <StatusTimeline steps={steps} orientation="vertical" />
          </Card>

          {renderNextAction()}
        </div>

        <MapView
          mode="route"
          pickupPoint={order.pickup.point}
          dropoffPoint={order.dropoff.point}
          driverPoint={lastPing ? { lat: lastPing.lat, lng: lastPing.lng } : undefined}
          pickupLabel={`Ramassage · ${order.pickup.commune}`}
          dropoffLabel={`Livraison · ${order.dropoff.commune}`}
          routeBadge={`${Math.ceil(order.distanceMeters / 1000)} km · Encaissement ${formatFcfa(order.codAmountFcfa)}`}
          heightClassName="h-[340px] xl:h-full xl:min-h-[560px]"
        />
      </div>
    </DriverWebShell>
  );
}

export default function DriverCoursePage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <DriverActiveCourseContent />
    </Suspense>
  );
}
