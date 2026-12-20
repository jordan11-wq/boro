'use client';

import { ORDER_STATUSES, ORDER_STATUS_LABELS, type OrderStatus } from '@boro/core';
import { Button, Card, PriceTag, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Download, Package, Plus, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { AdminKpiStrip, AdminShell } from '@/components/AdminShell';
import { downloadCsv } from '@/lib/csv';
import { useAdminData } from '@/providers/AdminProviders';

const COMMUNES = [
  'Marcory',
  'Cocody',
  'Plateau',
  'Treichville',
  'Koumassi',
  'Port-Bouët',
  'Yopougon',
  'Adjamé',
  'Abobo',
];

export default function AdminOrdersPage() {
  const data = useAdminData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [communeFilter, setCommuneFilter] = useState<string>('all');

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => data.orders.listOrders(),
  });

  const filtered = orders.filter((order) => {
    if (statusFilter !== 'all' && order.status !== statusFilter) return false;
    if (
      communeFilter !== 'all' &&
      order.pickup.commune !== communeFilter &&
      order.dropoff.commune !== communeFilter
    ) {
      return false;
    }
    const q = search.trim().toLowerCase();
    if (q) {
      const hay = `${order.publicRef} ${order.clientName} ${order.driverName ?? ''} ${order.pickup.commune} ${order.dropoff.commune}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const pendingCount = orders.filter((o) => o.status === 'en_attente').length;
  const inTransitCount = orders.filter(
    (o) =>
      o.status === 'livreur_trouve' ||
      o.status === 'arrive_ramassage' ||
      o.status === 'colis_recupere' ||
      o.status === 'en_route',
  ).length;
  const deliveredCount = orders.filter((o) => o.status === 'livre').length;
  const failedCount = orders.filter((o) => o.status === 'annule' || o.status === 'echec').length;

  const kpis = [
    {
      label: 'Total commandes',
      value: String(orders.length),
      delta: 'Live',
      deltaPositive: true,
      sublabel: 'Données Abidjan',
      icon: <Package className="h-5 w-5" />,
    },
    {
      label: 'En attente',
      value: String(pendingCount),
      delta: pendingCount > 0 ? 'À dispatcher' : 'OK',
      deltaPositive: pendingCount === 0,
      sublabel: 'Dispatch auto / manuel',
      icon: <Truck className="h-5 w-5" />,
    },
    {
      label: 'En cours',
      value: String(inTransitCount),
      deltaPositive: true,
      sublabel: 'Ramassage & transit',
      icon: <Truck className="h-5 w-5" />,
    },
    {
      label: 'Livrées',
      value: String(deliveredCount),
      deltaPositive: true,
      sublabel: 'Code 4 chiffres vérifié',
      icon: <CheckCircle2 className="h-5 w-5" />,
    },
    {
      label: 'Échecs / Annul.',
      value: String(failedCount),
      deltaPositive: true,
      sublabel: 'Suivi support',
      icon: <AlertCircle className="h-5 w-5" />,
    },
  ];

  const handleExportCsv = () => {
    downloadCsv(
      'boro-commandes-abidjan.csv',
      ['Référence', 'Client', 'Livreur', 'Statut', 'Départ', 'Arrivée', 'Prix FCFA', 'Commission FCFA', 'Date'],
      filtered.map((o) => [
        o.publicRef,
        o.clientName,
        o.driverName ?? 'Non attribué',
        ORDER_STATUS_LABELS[o.status],
        o.pickup.commune,
        o.dropoff.commune,
        o.priceFcfa,
        o.commissionFcfa,
        o.createdAt,
      ]),
    );
  };

  return (
    <AdminShell
      active="commandes"
      title="Commandes"
      searchPlaceholder="Rechercher #BR-XXXXXX, client, livreur…"
      searchValue={search}
      onSearchChange={setSearch}
      headerAction={
        <Link href="/commandes/nouvelle">
          <Button variant="dark" leftIcon={<Plus className="h-4 w-4" />}>
            Nouvelle commande
          </Button>
        </Link>
      }
    >
      <AdminKpiStrip items={kpis} />

      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Filtrer par statut"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as OrderStatus | 'all')}
              className="min-h-[44px] rounded-xl border border-surface-border bg-surface-muted px-4 text-sm font-semibold text-ink-950"
            >
              <option value="all">Tous les statuts</option>
              {ORDER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {ORDER_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <select
              aria-label="Filtrer par commune"
              value={communeFilter}
              onChange={(e) => setCommuneFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-surface-border bg-surface-muted px-4 text-sm font-semibold text-ink-950"
            >
              <option value="all">Toutes les communes</option>
              {COMMUNES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <Button
            variant="dark"
            size="md"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={handleExportCsv}
          >
            Exporter CSV ({filtered.length})
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                <th className="pb-3">Référence</th>
                <th className="pb-3">Client</th>
                <th className="pb-3">Livreur</th>
                <th className="pb-3">Statut</th>
                <th className="pb-3">Origine → Destination</th>
                <th className="pb-3">Prix</th>
                <th className="pb-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filtered.map((order) => (
                <tr key={order.id} className="hover:bg-surface-muted/60">
                  <td className="py-4 font-bold text-ink-950 tabular-nums">
                    <Link href={`/commandes/${order.publicRef}`} className="hover:text-brand-500">
                      #{order.publicRef}
                    </Link>
                  </td>
                  <td className="py-4 font-semibold text-ink-950">{order.clientName}</td>
                  <td className="py-4 text-ink-700">{order.driverName ?? 'Non attribué'}</td>
                  <td className="py-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="py-4 font-semibold text-ink-950">
                    {order.pickup.commune} → {order.dropoff.commune}
                  </td>
                  <td className="py-4">
                    <PriceTag amountFcfa={order.priceFcfa} size="sm" />
                  </td>
                  <td className="py-4 text-xs font-medium text-ink-500 tabular-nums">
                    {new Date(order.createdAt).toLocaleString('fr-CI', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between pt-2 text-xs text-ink-500">
          <span>
            Affichage de {filtered.length} commande{filtered.length > 1 ? 's' : ''} sur{' '}
            {orders.length}
          </span>
        </div>
      </Card>
    </AdminShell>
  );
}
