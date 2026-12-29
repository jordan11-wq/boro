'use client';

import {
  ORDER_STATUS_LABELS,
  evaluateClientCancellation,
  formatFcfa,
  type OrderStatus,
} from '@boro/core';
import type { OrderRecord } from '@boro/core/data';
import {
  BigButton,
  Card,
  MapView,
  PriceTag,
  StarRating,
  StatusBadge,
  StatusTimeline,
  type TimelineStep,
} from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ExternalLink,
  KeyRound,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  RefreshCw,
  Share2,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { DetailPageSkeleton } from '@/components/MotionPrimitives';
import { OrderChatDrawer } from '@/components/OrderChatDrawer';
import { useClientData } from '@/providers/ClientProviders';
import { useToast } from '@/providers/ToastProvider';

const ORDERED_FLOW: readonly OrderStatus[] = [
  'en_attente',
  'livreur_trouve',
  'arrive_ramassage',
  'colis_recupere',
  'en_route',
  'livre',
];

function buildTimelineSteps(order: OrderRecord): TimelineStep[] {
  const currentIdx = ORDERED_FLOW.indexOf(order.status);
  return ORDERED_FLOW.map((status, idx) => {
    const ev = order.events.find((e) => e.status === status);
    const timestamp = ev
      ? new Date(ev.createdAt).toLocaleTimeString('fr-CI', { hour: '2-digit', minute: '2-digit' })
      : undefined;

    let state: TimelineStep['state'] = 'upcoming';
    if (order.status === 'livre' || (currentIdx >= 0 && idx < currentIdx)) {
      state = 'done';
    } else if (idx === currentIdx) {
      state = 'current';
    }

    const subtitle =
      ev?.note ??
      (status === 'en_attente'
        ? order.pickup.commune
        : status === 'livre'
          ? 'Remise avec code à 4 chiffres'
          : order.dropoff.commune);

    return {
      id: status,
      label: ORDER_STATUS_LABELS[status],
      subtitle,
      timestamp,
      state,
    };
  });
}

function LiveOrderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? '';
  const data = useClientData();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: session } = useClientSession();
  const [notice, setNotice] = useState<string | null>(null);
  const [liveTick, setLiveTick] = useState(0);
  const [chatOpen, setChatOpen] = useState(false);
  const [confirmReassign, setConfirmReassign] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
    enabled: Boolean(orderId),
    refetchInterval: 2000,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['order-messages', orderId],
    queryFn: () => data.orders.listMessages(orderId),
    enabled: Boolean(order?.driverId),
    refetchInterval: 2500,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTick((t) => t + 1);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const liveDriverPoint = useMemo(() => {
    if (!order || !order.driverId) return undefined;
    const baseProgress =
      order.status === 'livreur_trouve'
        ? 0.15
        : order.status === 'arrive_ramassage'
          ? 0.25
          : order.status === 'colis_recupere'
            ? 0.45
            : order.status === 'en_route'
              ? Math.min(0.92, 0.55 + (liveTick % 12) * 0.03)
              : 1;
    return {
      lat:
        order.pickup.point.lat +
        (order.dropoff.point.lat - order.pickup.point.lat) * baseProgress,
      lng:
        order.pickup.point.lng +
        (order.dropoff.point.lng - order.pickup.point.lng) * baseProgress,
    };
  }, [order, liveTick]);

  const cancelMutation = useMutation({
    mutationFn: () => data.orders.cancelOrder(orderId, 'Annulée par le client depuis le suivi'),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['client-orders'] });
      setNotice(
        updated.cancelFeeFcfa > 0
          ? `Course annulée (frais de ${formatFcfa(updated.cancelFeeFcfa)}).`
          : 'Course annulée gratuitement.',
      );
    },
    onError: (err) => {
      setNotice(err instanceof Error ? err.message : 'Annulation impossible.');
    },
  });

  const reassignMutation = useMutation({
    mutationFn: () =>
      data.orders.reassignDriver(orderId, 'Changement de livreur demandé par le client'),
    onSuccess: (updated) => {
      setConfirmReassign(false);
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['client-orders'] });
      toast.info(
        'Nouveau livreur recherché',
        `La course #${updated.publicRef} est renvoyée aux livreurs disponibles proches.`,
      );
      router.replace(`/recherche?id=${updated.publicRef}`);
    },
    onError: (err) => {
      setNotice(err instanceof Error ? err.message : 'Changement de livreur impossible.');
    },
  });

  if (isLoading) {
    return (
      <ClientWebShell active="historique" pageTitle={`Course #${orderId}`} backHref="/historique">
        <DetailPageSkeleton />
      </ClientWebShell>
    );
  }

  if (!order) {
    return (
      <ClientWebShell active="historique" pageTitle="Course introuvable" backHref="/historique">
        <Card padding="lg" className="space-y-4">
          <p className="text-sm text-ink-700">Aucune course trouvée pour #{orderId}.</p>
          <Link href="/accueil">
            <BigButton variant="primary" fullWidth={false} className="px-6">
              Nouvelle livraison
            </BigButton>
          </Link>
        </Card>
      </ClientWebShell>
    );
  }

  const steps = buildTimelineSteps(order);
  const cancelCheck = evaluateClientCancellation(order.status, new Date(order.createdAt));
  const driverInitials = (order.driverName ?? 'BR')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const shareText = encodeURIComponent(
    `Suivez votre colis FastLivrô #${order.publicRef} (${order.pickup.commune} → ${order.dropoff.commune}). Code de remise : ${order.deliveryCode}. Lien : /suivi?t=${order.trackingToken}`,
  );

  return (
    <ClientWebShell active="historique" fullBleed>
      <div className="grid min-h-[calc(100vh-64px)] grid-cols-1 lg:grid-cols-[440px_1fr]">
        {/* Panneau gauche : Fiche suivi & chronologie */}
        <section className="order-2 flex flex-col justify-between border-r border-surface-border bg-surface p-5 sm:p-6 lg:order-1 lg:h-[calc(100vh-64px)] lg:overflow-y-auto">
          <div className="space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-ink-500">
                  Suivi en direct
                </p>
                <h1 className="text-2xl font-extrabold text-ink-950 tabular-nums">
                  #{order.publicRef}
                </h1>
              </div>
              <StatusBadge status={order.status} />
            </div>

            {order.driverName ? (
              <Card variant="muted" padding="md" className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink-950 text-sm font-extrabold text-white">
                    {driverInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-extrabold text-ink-950">
                        {order.driverName}
                      </p>
                      <StarRating value={order.driverRating ?? 4.9} variant="pill" readOnly />
                    </div>
                    <p className="truncate text-xs text-ink-500">
                      Plaque · {order.driverPlate ?? 'En attente'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    aria-label="Ouvrir le chat avec le livreur"
                    className="relative flex h-10 items-center gap-1.5 rounded-full bg-brand-100 px-3 text-xs font-extrabold text-brand-700 transition-colors hover:bg-brand-200"
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>Chat</span>
                    {messages.length > 0 && (
                      <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-500 px-1 font-mono text-[10px] font-bold text-white">
                        {messages.length}
                      </span>
                    )}
                  </button>
                  <a
                    href={`tel:${order.dropoff.contactPhone}`}
                    aria-label="Appeler"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-500 text-white shadow-cta transition-transform hover:bg-brand-600"
                  >
                    <Phone className="h-4 w-4" />
                  </a>
                </div>
              </Card>
            ) : (
              <Card variant="muted" padding="md">
                <p className="text-sm font-bold text-ink-950">Aucun livreur assigné pour le moment</p>
                <p className="mt-1 text-xs text-ink-500">
                  La commande est en diffusion auprès des livreurs proches de {order.pickup.commune}.
                </p>
              </Card>
            )}

            {/* Code à 4 chiffres de remise */}
            <div className="flex items-center justify-between rounded-2xl border border-brand-200 bg-brand-50/70 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-brand-600" />
                <div>
                  <p className="text-xs font-bold text-brand-700">Code de remise (destinataire)</p>
                  <p className="text-[11px] text-brand-700/80">
                    À communiquer uniquement à la réception du colis
                  </p>
                </div>
              </div>
              <span className="rounded-xl bg-white px-3 py-1.5 text-lg font-extrabold tracking-widest text-ink-950 shadow-card tabular-nums">
                {order.deliveryCode}
              </span>
            </div>

            <div className="space-y-3 rounded-2xl border border-surface-border bg-surface-subtle p-4">
              <div className="flex items-start gap-3">
                <Navigation className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <div>
                  <p className="text-xs text-ink-500">Expéditeur · {order.pickup.commune}</p>
                  <p className="text-sm font-bold text-ink-950">{order.pickup.landmarkText}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ink-950" />
                <div>
                  <p className="text-xs text-ink-500">Destinataire · {order.dropoff.commune}</p>
                  <p className="text-sm font-bold text-ink-950">{order.dropoff.landmarkText}</p>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-surface-border pt-3">
                <span className="text-xs font-semibold text-ink-500">
                  Prix fixe · {order.paymentMethod === 'especes' ? 'Espèces' : order.paymentMethod}
                </span>
                <PriceTag amountFcfa={order.priceFcfa} size="md" />
              </div>
            </div>

            <div>
              <h2 className="mb-3 text-sm font-extrabold text-ink-950">Chronologie de la course</h2>
              <StatusTimeline steps={steps} orientation="vertical" />
            </div>

            {notice && (
              <p className="rounded-xl bg-brand-50 px-3.5 py-2.5 text-xs font-semibold text-brand-700">
                {notice}
              </p>
            )}
          </div>

          <div className="space-y-2.5 pt-6">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={`https://wa.me/?text=${shareText}`}
                target="_blank"
                rel="noreferrer"
                className="block"
              >
                <BigButton variant="primary" leftIcon={<Share2 className="h-4 w-4" />}>
                  Partager WhatsApp
                </BigButton>
              </a>
              <Link href={`/suivi?t=${order.trackingToken}`} className="block">
                <BigButton variant="outline" leftIcon={<ExternalLink className="h-4 w-4" />}>
                  Lien public
                </BigButton>
              </Link>
            </div>

            {order.status === 'livreur_trouve' && (
              <div className="rounded-2xl border border-[#EAE6E0] bg-[#FAF8F5] p-3">
                {!confirmReassign ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReassign(true)}
                    className="flex w-full items-center justify-center gap-2 text-xs font-bold text-ink-700 transition-colors hover:text-brand-600"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Changer de livreur (avant ramassage)</span>
                  </button>
                ) : (
                  <div className="space-y-2.5 text-center">
                    <p className="text-xs font-semibold text-ink-700">
                      Libérer {order.driverName} et rechercher un autre livreur proche ?
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmReassign(false)}
                        className="rounded-xl border border-surface-border bg-white py-2 text-xs font-bold text-ink-700 hover:bg-surface-muted"
                      >
                        Garder ce livreur
                      </button>
                      <button
                        type="button"
                        disabled={reassignMutation.isPending}
                        onClick={() => reassignMutation.mutate()}
                        className="rounded-xl bg-ink-950 py-2 text-xs font-bold text-white hover:bg-ink-900 disabled:opacity-50"
                      >
                        {reassignMutation.isPending ? 'Recherche…' : 'Oui, changer'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {cancelCheck.allowed && (
              <button
                type="button"
                disabled={cancelMutation.isPending}
                onClick={() => cancelMutation.mutate()}
                className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-xs font-bold text-status-danger-fg hover:bg-status-danger-bg/60"
              >
                <XCircle className="h-4 w-4" />
                <span>
                  {cancelCheck.feeFcfa > 0
                    ? `Annuler la course (frais ${formatFcfa(cancelCheck.feeFcfa)})`
                    : 'Annuler gratuitement'}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Grande carte temps réel */}
        <section className="order-1 lg:order-2">
          <MapView
            mode="route"
            showDriver={Boolean(order.driverId)}
            pickupPoint={order.pickup.point}
            dropoffPoint={order.dropoff.point}
            driverPoint={liveDriverPoint}
            pickupLabel={order.pickup.commune}
            dropoffLabel={order.dropoff.commune}
            routeBadge={`${ORDER_STATUS_LABELS[order.status]} · ${Math.ceil(order.distanceMeters / 1000)} km`}
            trafficBadge="GPS temps réel actif · Synchronisé en direct"
            heightClassName="h-[320px] rounded-none border-0 lg:h-[calc(100vh-64px)]"
          />
        </section>
      </div>

      {order.driverName && (
        <OrderChatDrawer
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          orderId={order.publicRef}
          orderRef={order.publicRef}
          driverName={order.driverName}
          driverPlate={order.driverPlate}
          clientName={session?.user.fullName ?? order.clientName}
        />
      )}
    </ClientWebShell>
  );
}

export default function ClientLiveOrderPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/historique">
      <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
        <LiveOrderContent />
      </Suspense>
    </ClientAuthGate>
  );
}
