'use client';

import { ORDER_STATUSES, ORDER_STATUS_LABELS, formatFcfa } from '@boro/core';
import {
  Button,
  Card,
  MapView,
  MotoIcon,
  PriceTag,
  RevenueAreaChart,
  StatusBadge,
} from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle, Clock, Package, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';

import { AdminKpiStrip } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

const DAY_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;

type FilterTab = 'all' | 'en_route' | 'en_attente' | 'livre';

const FILTER_TABS: ReadonlyArray<{ key: FilterTab; label: string }> = [
  { key: 'all', label: 'Toutes' },
  { key: 'en_route', label: 'En route' },
  { key: 'en_attente', label: 'En attente' },
  { key: 'livre', label: 'Livré' },
];

export function AdminDashboardClient() {
  const data = useAdminData();
  const [filter, setFilter] = useState<FilterTab>('all');

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => data.orders.listOrders(),
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: () => data.drivers.listDrivers(),
  });

  const onlineDrivers = drivers.filter((d) => d.status === 'valide' && d.isOnline);
  const totalRevenue = orders
    .filter((o) => o.status !== 'annule' && o.status !== 'echec')
    .reduce((sum, o) => sum + o.priceFcfa, 0);
  const totalCommission = orders
    .filter((o) => o.status !== 'annule' && o.status !== 'echec')
    .reduce((sum, o) => sum + o.commissionFcfa, 0);

  const urgentOrders = orders.filter((o) => o.status === 'en_attente' && o.needsManual);
  const firstUrgent = urgentOrders[0] ?? orders.find((o) => o.status === 'en_attente');
  const featuredLive = orders.find((o) => o.status === 'en_route') ?? orders[0];

  const visibleOrders = (
    filter === 'all' ? orders : orders.filter((o) => o.status === filter)
  ).slice(0, 8);

  const deliveredOrders = orders.filter((o) => o.status === 'livre');
  const activeOrders = orders.filter(
    (o) => o.status !== 'livre' && o.status !== 'annule' && o.status !== 'echec',
  );

  const sevenDaySeries = useMemo(() => {
    const today = new Date();
    const buckets: Array<{ key: string; label: string; orders: number; revenueFcfa: number }> = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      buckets.push({
        key: d.toISOString().slice(0, 10),
        label: DAY_LABELS[d.getDay()] ?? 'Jour',
        orders: 0,
        revenueFcfa: 0,
      });
    }
    const byKey = new Map(buckets.map((b) => [b.key, b]));
    for (const order of orders) {
      if (order.status === 'annule' || order.status === 'echec') continue;
      const key = order.createdAt.slice(0, 10);
      const bucket = byKey.get(key);
      if (bucket) {
        bucket.orders += 1;
        bucket.revenueFcfa += order.priceFcfa;
      }
    }
    return buckets.map(({ label, orders: count, revenueFcfa }) => ({
      label,
      orders: count,
      revenueFcfa,
    }));
  }, [orders]);

  const dashboardKpis = [
    {
      label: 'Courses totales',
      value: `${orders.length} course${orders.length > 1 ? 's' : ''}`,
      delta: `${deliveredOrders.length} livrée${deliveredOrders.length > 1 ? 's' : ''}`,
      deltaPositive: true,
      sublabel: 'Abidjan · Temps réel',
      icon: <Package className="h-5 w-5" />,
    },
    {
      label: 'Livreurs actifs',
      value: `${onlineDrivers.length} en ligne`,
      delta: `${drivers.filter((d) => d.status === 'valide').length} validés`,
      deltaPositive: true,
      sublabel: 'Géolocalisés temps réel',
      icon: <MotoIcon className="h-5 w-5" />,
    },
    {
      label: 'CA cumulé',
      value: formatFcfa(totalRevenue),
      delta: `${orders.filter((o) => o.status !== 'annule' && o.status !== 'echec').length} actives/livrées`,
      deltaPositive: true,
      sublabel: `Commissions nettes : ${formatFcfa(totalCommission)}`,
      icon: <Wallet className="h-5 w-5" />,
    },
    {
      label: 'Courses en cours',
      value: `${activeOrders.length}`,
      delta: urgentOrders.length > 0 ? `${urgentOrders.length} urgente(s)` : 'Dispatch fluide',
      deltaPositive: urgentOrders.length === 0,
      sublabel: 'Objectif prise en charge < 2 min',
      icon: <Clock className="h-5 w-5" />,
    },
  ];

  return (
    <div className="space-y-5">
      <AdminKpiStrip items={dashboardKpis} />

      {/* Bandeau d'exception prioritaire dynamique */}
      {firstUrgent && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/90 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
            <p className="text-sm font-bold text-amber-950">
              {urgentOrders.length > 0
                ? `${urgentOrders.length} course${urgentOrders.length > 1 ? 's' : ''} sans livreur (> 5 min)`
                : 'Course en attente de livreur'}{' '}
              · <span className="tabular-nums">#{firstUrgent.publicRef}</span> ·{' '}
              {firstUrgent.pickup.commune} → {firstUrgent.dropoff.commune}
            </p>
          </div>
          <Link href={`/commandes/${firstUrgent.publicRef}`}>
            <Button variant="dark" size="sm">
              Attribuer
            </Button>
          </Link>
        </div>
      )}

      {/* Split 2 colonnes : Courbe + Tableau à gauche · Carte dispatch + fiche flottante à droite */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <div className="space-y-6">
          <Card padding="lg" className="space-y-4">
            <h2 className="text-base font-extrabold text-ink-950">
              Volume de courses &amp; Revenus — 7 derniers jours
            </h2>
            <RevenueAreaChart data={sevenDaySeries} />
          </Card>

          <Card padding="lg" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-ink-950">
                Suivi des commandes en direct
              </h2>
              <Link href="/commandes" className="text-xs font-bold text-brand-500 hover:underline">
                Voir tout ({orders.length}) ›
              </Link>
            </div>

            <div className="flex items-center gap-1 border-b border-surface-border">
              {FILTER_TABS.map((tab) => {
                const isActive = filter === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setFilter(tab.key)}
                    className={
                      isActive
                        ? 'border-b-2 border-ink-950 px-3 pb-2.5 text-xs font-extrabold text-ink-950'
                        : 'border-b-2 border-transparent px-3 pb-2.5 text-xs font-semibold text-ink-500 hover:text-ink-950'
                    }
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border text-xs font-semibold text-ink-400">
                    <th className="pb-2.5">ID</th>
                    <th className="pb-2.5">Itinéraire</th>
                    <th className="pb-2.5">Livreur</th>
                    <th className="pb-2.5">Statut</th>
                    <th className="pb-2.5">Heure</th>
                    <th className="pb-2.5 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {visibleOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-surface-subtle">
                      <td className="py-3 font-bold text-ink-950 tabular-nums">
                        <Link
                          href={`/commandes/${order.publicRef}`}
                          className="hover:text-brand-500"
                        >
                          #{order.publicRef}
                        </Link>
                      </td>
                      <td className="py-3 font-semibold text-ink-700">
                        {order.pickup.commune} → {order.dropoff.commune}
                      </td>
                      <td className="py-3 text-ink-700">{order.driverName ?? '—'}</td>
                      <td className="py-3">
                        <StatusBadge status={order.status} showDot={false} />
                      </td>
                      <td className="py-3 text-xs font-medium text-ink-500 tabular-nums">
                        {new Date(order.createdAt).toLocaleTimeString('fr-CI', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-3 text-right">
                        <PriceTag amountFcfa={order.priceFcfa} size="sm" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Colonne droite : Carte de dispatch temps réel + fiche flottante */}
        <Card padding="lg" className="flex flex-col space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-ink-950">
              Carte de dispatch en temps réel — Abidjan
            </h2>
            <Link href="/carte" className="text-xs font-bold text-brand-500 hover:underline">
              Plein écran ›
            </Link>
          </div>

          <MapView
            mode="dispatch"
            fleetMarkers={drivers
              .filter((d) => d.status === 'valide')
              .map((d) => ({
                id: d.id,
                label: d.fullName,
                point: d.location,
                isOnline: d.isOnline,
              }))}
            heightClassName="h-[460px] flex-1"
            showControls={false}
            overlayTop={
              featuredLive ? (
                <Link
                  href={`/commandes/${featuredLive.publicRef}`}
                  className="ml-auto block w-56 rounded-2xl border border-surface-border bg-surface/95 p-3.5 shadow-elevated backdrop-blur hover:border-brand-300"
                >
                  <p className="text-xs font-extrabold text-ink-950 tabular-nums">
                    #{featuredLive.publicRef}
                  </p>
                  <ol className="mt-2.5 space-y-2 text-xs">
                    <li className="flex items-center gap-2 font-semibold text-ink-700">
                      <span className="h-2 w-2 rounded-full bg-brand-500" />
                      <span>{featuredLive.pickup.commune}</span>
                    </li>
                    <li className="flex items-center gap-2 font-semibold text-ink-700">
                      <span className="h-2 w-2 rounded-full bg-brand-500" />
                      <span>{featuredLive.dropoff.commune}</span>
                    </li>
                    <li className="flex items-start gap-2 font-bold text-ink-950">
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-status-success-fg" />
                      <div>
                        <p>{ORDER_STATUS_LABELS[featuredLive.status]}</p>
                        <p className="text-[11px] font-medium text-ink-500">
                          {featuredLive.driverName ?? 'En attente'} ·{' '}
                          {featuredLive.driverPlate ?? 'Dispatch'}
                        </p>
                      </div>
                    </li>
                  </ol>
                </Link>
              ) : undefined
            }
          />

          <div className="border-t border-surface-border pt-3">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-ink-400">
              Statuts officiels (@boro/core)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ORDER_STATUSES.map((status) => (
                <StatusBadge key={status} status={status} label={ORDER_STATUS_LABELS[status]} />
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
