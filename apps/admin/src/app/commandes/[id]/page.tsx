'use client';

import {
  ORDER_STATUS_LABELS,
  VEHICLE_META,
  formatCiPhone,
  formatFcfa,
  isTerminalOrderStatus,
} from '@boro/core';
import {
  BigButton,
  Button,
  Card,
  MapView,
  PriceTag,
  StatusBadge,
  StatusTimeline,
} from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Clock, Hash, Phone, UserCheck, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminOrderDetailPage() {
  const params = useParams<{ id?: string | string[] }>();
  const orderId = Array.isArray(params?.id) ? (params.id[0] ?? '') : (params?.id ?? '');
  const data = useAdminData();
  const queryClient = useQueryClient();

  const [selectedDriverId, setSelectedDriverId] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['admin-order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
  });

  const { data: validatedDrivers = [] } = useQuery({
    queryKey: ['admin-drivers-validated'],
    queryFn: () => data.drivers.listDrivers({ status: 'valide' }),
  });

  const assignMutation = useMutation({
    mutationFn: (driverId: string) => data.admin.assignDriver(orderId, driverId),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      setFeedback(`Commande #${updated.publicRef} attribuée à ${updated.driverName}.`);
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Attribution impossible.');
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => data.orders.cancelOrder(orderId, 'Annulée depuis le dispatch Admin'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      setFeedback('Commande annulée.');
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Annulation refusée.');
    },
  });

  if (isLoading || !order) {
    return (
      <AdminShell active="commandes" breadcrumb="Commandes → Détail" title={`Commande #${orderId}`}>
        <Card padding="lg">
          <p className="text-sm text-ink-500">
            {isLoading ? 'Chargement de la fiche commande…' : 'Commande introuvable.'}
          </p>
        </Card>
      </AdminShell>
    );
  }

  const timeline = order.events.map((ev, idx) => ({
    id: ev.id,
    label: ORDER_STATUS_LABELS[ev.status],
    subtitle: ev.note,
    timestamp: new Date(ev.createdAt).toLocaleString('fr-CI', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }),
    state: idx === order.events.length - 1 && !isTerminalOrderStatus(order.status)
      ? ('current' as const)
      : ('done' as const),
  }));

  const targetDriverId = selectedDriverId || validatedDrivers[0]?.id || '';

  return (
    <AdminShell
      active="commandes"
      breadcrumb="Commandes → Détail"
      title={`Commande #${order.publicRef}`}
      headerAction={
        <Link href="/commandes">
          <Button variant="secondary">← Toutes les commandes</Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[400px_1fr]">
        <Card padding="lg" className="space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-xl font-extrabold text-ink-950">#{order.publicRef}</h2>
              <p className="mt-0.5 text-sm font-semibold text-ink-500">
                {order.pickup.commune} → {order.dropoff.commune}
              </p>
            </div>
            <StatusBadge status={order.status} />
          </div>

          <div className="divide-y divide-surface-border border-y border-surface-border">
            <div className="flex items-center gap-3 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-950 text-white">
                <Clock className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs text-ink-500">
                  Véhicule · {VEHICLE_META[order.vehicleType].label} ·{' '}
                  {Math.ceil(order.distanceMeters / 1000)} km
                </p>
                <p className="text-sm font-bold text-ink-950">
                  Créée le{' '}
                  {new Date(order.createdAt).toLocaleString('fr-CI', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-950 text-white">
                <Hash className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs text-ink-500">Client · Destinataire</p>
                <p className="text-sm font-bold text-ink-950">
                  {order.clientName} → {order.dropoff.contactName}
                </p>
                <p className="text-xs text-ink-500 tabular-nums">
                  {formatCiPhone(order.pickup.contactPhone)} /{' '}
                  {formatCiPhone(order.dropoff.contactPhone)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 py-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-950 text-white">
                <Banknote className="h-4 w-4" />
              </span>
              <div className="flex flex-1 items-center justify-between">
                <div>
                  <p className="text-xs text-ink-500">
                    Paiement · {order.paymentMethod} (commission {formatFcfa(order.commissionFcfa)})
                  </p>
                  <p className="text-sm font-bold text-ink-950">
                    COD : {formatFcfa(order.codAmountFcfa)} · Code : {order.deliveryCode}
                  </p>
                </div>
                <PriceTag amountFcfa={order.priceFcfa} size="md" />
              </div>
            </div>
          </div>

          {/* Snapshot figé du calcul tarifaire (price_breakdown) */}
          <div className="space-y-2 rounded-2xl border border-surface-border bg-surface-subtle p-4 text-xs">
            <div className="flex items-center justify-between">
              <p className="font-extrabold uppercase tracking-wide text-ink-700">
                Snapshot tarifaire figé
              </p>
              <span className="font-mono text-[11px] font-semibold text-ink-500">
                {order.priceBreakdown ? `${order.priceBreakdown.billedKm} km` : `${(order.distanceMeters / 1000).toFixed(1)} km`}
              </span>
            </div>
            <div className="space-y-1 pt-1">
              <div className="flex justify-between">
                <span className="text-ink-500">Course ({VEHICLE_META[order.vehicleType].label})</span>
                <span className="font-mono font-bold text-ink-950">
                  {formatFcfa(order.priceBreakdown?.coursePriceFcfa ?? order.priceFcfa)}
                </span>
              </div>
              {(order.priceBreakdown?.extraStopsFcfa ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-500">Arrêts supplémentaires</span>
                  <span className="font-mono font-semibold">
                    +{formatFcfa(order.priceBreakdown!.extraStopsFcfa)}
                  </span>
                </div>
              )}
              {(order.priceBreakdown?.waitingFcfa ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-500">Attente</span>
                  <span className="font-mono font-semibold">
                    +{formatFcfa(order.priceBreakdown!.waitingFcfa)}
                  </span>
                </div>
              )}
              {(order.priceBreakdown?.handlingFcfa ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-500">Manutention</span>
                  <span className="font-mono font-semibold">
                    +{formatFcfa(order.priceBreakdown!.handlingFcfa)}
                  </span>
                </div>
              )}
              {(order.priceBreakdown?.nightSurchargeFcfa ?? 0) > 0 && (
                <div className="flex justify-between text-brand-600">
                  <span>Majoration nuit</span>
                  <span className="font-mono font-bold">
                    +{formatFcfa(order.priceBreakdown!.nightSurchargeFcfa)}
                  </span>
                </div>
              )}
              {(order.priceBreakdown?.priorityFeeFcfa ?? 0) > 0 && (
                <div className="flex justify-between text-status-success-fg">
                  <span>Frais de priorité (100 % livreur)</span>
                  <span className="font-mono font-bold">
                    +{formatFcfa(order.priceBreakdown!.priorityFeeFcfa)}
                  </span>
                </div>
              )}
              {(order.priceBreakdown?.codFeeFcfa ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-ink-500">Frais encaissement COD (plateforme)</span>
                  <span className="font-mono font-semibold">
                    +{formatFcfa(order.priceBreakdown!.codFeeFcfa)}
                  </span>
                </div>
              )}
              <div className="mt-2 grid grid-cols-3 gap-2 border-t border-surface-border pt-2">
                <div>
                  <p className="text-[10px] text-ink-500">Total client</p>
                  <p className="font-mono font-extrabold text-ink-950">
                    {formatFcfa(order.priceFcfa)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-status-success-fg">Gain net livreur</p>
                  <p className="font-mono font-extrabold text-status-success-fg">
                    {formatFcfa(order.driverEarningFcfa)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-brand-600">Revenu plateforme</p>
                  <p className="font-mono font-extrabold text-brand-600">
                    {formatFcfa(
                      order.priceBreakdown?.platformRevenueFcfa ?? order.commissionFcfa,
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Fiche livreur assigné */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 text-sm font-extrabold text-brand-700">
                {(order.driverName ?? '--').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-extrabold text-ink-950">
                  {order.driverName ?? 'Aucun livreur assigné'}
                </p>
                <p className="text-xs text-ink-500">
                  {order.driverPlate ? `Plaque · ${order.driverPlate}` : 'En attente de dispatch'}
                </p>
              </div>
            </div>
            <a
              href={`tel:${order.pickup.contactPhone}`}
              aria-label="Appeler"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-surface-border bg-surface text-ink-950"
            >
              <Phone className="h-4 w-4" />
            </a>
          </div>

          {/* Attribution manuelle réelle */}
          {!isTerminalOrderStatus(order.status) && (
            <div className="space-y-3 rounded-2xl border border-surface-border bg-surface-subtle p-4">
              <label
                htmlFor="manual-driver"
                className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-ink-700"
              >
                <UserCheck className="h-3.5 w-3.5 text-brand-500" />
                <span>Attribution manuelle</span>
              </label>
              <select
                id="manual-driver"
                value={targetDriverId}
                onChange={(e) => setSelectedDriverId(e.target.value)}
                className="min-h-[46px] w-full rounded-xl border border-surface-border bg-surface px-3 text-sm font-semibold text-ink-950"
              >
                {validatedDrivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName} ({d.commune} · {d.isOnline ? 'En ligne' : 'Hors ligne'})
                  </option>
                ))}
              </select>
              <BigButton
                variant="primary"
                disabled={!targetDriverId}
                loading={assignMutation.isPending}
                onClick={() => assignMutation.mutate(targetDriverId)}
              >
                Attribuer manuellement
              </BigButton>
              {order.status !== 'colis_recupere' && order.status !== 'en_route' && (
                <button
                  type="button"
                  disabled={cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate()}
                  className="flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-bold text-status-danger-fg hover:underline"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Annuler la commande</span>
                </button>
              )}
            </div>
          )}

          {feedback && (
            <p className="rounded-xl bg-brand-50 px-3.5 py-2.5 text-xs font-bold text-brand-700">
              {feedback}
            </p>
          )}

          <div className="pt-2">
            <h3 className="mb-4 text-base font-extrabold text-ink-950">Chronologie de suivi</h3>
            <StatusTimeline steps={timeline} orientation="vertical" />
          </div>
        </Card>

        <MapView
          heightClassName="min-h-[480px] h-full"
          showDriver={Boolean(order.driverId)}
          pickupPoint={order.pickup.point}
          dropoffPoint={order.dropoff.point}
          pickupLabel={`Départ · ${order.pickup.commune}`}
          dropoffLabel={`Arrivée · ${order.dropoff.commune}`}
          overlayBottom={
            <div className="ml-auto max-w-[210px] rounded-2xl border border-white/80 bg-ink-950/90 p-3 text-white shadow-elevated backdrop-blur">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">GPS en direct</span>
                <span className="rounded-pill bg-status-success-fg px-2 py-0.5 text-[10px] font-bold">
                  Live
                </span>
              </div>
              <p className="mt-1 text-[11px] text-ink-200">
                {order.driverName ?? 'En recherche'} · {ORDER_STATUS_LABELS[order.status]}
              </p>
            </div>
          }
        />
      </div>
    </AdminShell>
  );
}
