'use client';

import { VEHICLE_META, isTerminalOrderStatus } from '@boro/core';
import type { OrderRecord } from '@boro/core/data';
import { Button, Card, EmptyState, PriceTag, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, Package, Plus, RotateCcw, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { OrderCardSkeleton } from '@/components/MotionPrimitives';
import { useClientData } from '@/providers/ClientProviders';
import { useToast } from '@/providers/ToastProvider';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

type FilterTab = 'all' | 'active' | 'livre' | 'closed';

const TABS: ReadonlyArray<{ key: FilterTab; label: string }> = [
  { key: 'all', label: 'Toutes' },
  { key: 'active', label: 'En cours' },
  { key: 'livre', label: 'Livrées' },
  { key: 'closed', label: 'Annulées / Échec' },
];

function ClientHistoryContent() {
  const router = useRouter();
  const data = useClientData();
  const toast = useToast();
  const { data: session } = useClientSession();
  const loadFromOrder = useOrderDraftStore((s) => s.loadFromOrder);
  const clientId = session?.user.id ?? '';
  const [filter, setFilter] = useState<FilterTab>('all');
  const [query, setQuery] = useState('');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['client-orders', clientId],
    queryFn: () => data.orders.listOrders({ clientId }),
    enabled: Boolean(clientId),
  });

  const counts: Record<FilterTab, number> = {
    all: orders.length,
    active: orders.filter((o) => !isTerminalOrderStatus(o.status)).length,
    livre: orders.filter((o) => o.status === 'livre').length,
    closed: orders.filter((o) => o.status === 'annule' || o.status === 'echec').length,
  };

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = orders.filter((order) => {
    if (filter === 'active' && isTerminalOrderStatus(order.status)) return false;
    if (filter === 'livre' && order.status !== 'livre') return false;
    if (filter === 'closed' && order.status !== 'annule' && order.status !== 'echec') return false;
    if (normalizedQuery) {
      const hay = [
        order.publicRef,
        order.pickup.commune,
        order.dropoff.commune,
        order.pickup.landmarkText,
        order.dropoff.landmarkText,
        order.driverName ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const handleReorder = (order: OrderRecord) => {
    loadFromOrder(order);
    toast.success(
      'Trajet pré-rempli',
      `${order.pickup.commune} → ${order.dropoff.commune} prêt à être commandé.`,
    );
    router.push(session?.user ? '/accueil' : '/inscription?next=/accueil');
  };

  return (
    <ClientWebShell
      active="historique"
      pageTitle="Mes courses"
      pageSubtitle="Retrouvez l'historique complet de vos expéditions à Abidjan et recommandez un trajet en 1 clic."
      rightAction={
        <Link href={session?.user ? '/accueil' : '/inscription?next=/accueil'}>
          <Button variant="primary" leftIcon={<Plus className="h-4 w-4" />}>
            Nouvelle livraison
          </Button>
        </Link>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {TABS.map((tab) => {
              const active = tab.key === filter;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={
                    active
                      ? 'inline-flex items-center gap-1.5 rounded-pill bg-ink-950 px-4 py-2 text-xs font-bold text-white'
                      : 'inline-flex items-center gap-1.5 rounded-pill border border-surface-border bg-surface px-4 py-2 text-xs font-semibold text-ink-700 hover:bg-surface-muted'
                  }
                >
                  <span>{tab.label}</span>
                  <span
                    className={
                      active
                        ? 'rounded-pill bg-white/15 px-1.5 py-0.5 font-mono text-[10px]'
                        : 'rounded-pill bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-ink-500'
                    }
                  >
                    {counts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une référence, commune…"
              className="min-h-[40px] w-full rounded-pill border border-surface-border bg-surface pl-10 pr-4 text-xs font-medium text-ink-950 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <OrderCardSkeleton />
            <OrderCardSkeleton />
            <OrderCardSkeleton />
            <OrderCardSkeleton />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Package className="h-7 w-7" />}
            title="Aucune course trouvée"
            description="Commandez une livraison en 1 minute ou modifiez vos filtres pour voir vos courses."
            action={
              <Link href={session?.user ? '/accueil' : '/inscription?next=/accueil'}>
                <Button variant="primary">Nouvelle livraison</Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {filtered.map((order) => {
              const isTerminal = isTerminalOrderStatus(order.status);
              const href =
                order.status === 'en_attente'
                  ? `/recherche?id=${order.publicRef}`
                  : !isTerminal
                    ? `/course?id=${order.publicRef}`
                    : `/historique/detail?id=${order.publicRef}`;

              const formattedDate = new Date(order.createdAt).toLocaleString('fr-CI', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <Card
                  key={order.id}
                  padding="lg"
                  className="boro-card-lift flex h-full flex-col justify-between space-y-3 hover:border-brand-300"
                >
                  <Link href={href} className="block space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-ink-500 tabular-nums">
                        #{order.publicRef}
                      </span>
                      <StatusBadge status={order.status} />
                    </div>
                    <p className="text-base font-extrabold text-ink-950">
                      {order.pickup.commune} → {order.dropoff.commune}
                    </p>
                    <p className="text-sm text-ink-500">
                      {order.driverName
                        ? `${order.driverName} · ${VEHICLE_META[order.vehicleType].label}`
                        : `En attente · ${VEHICLE_META[order.vehicleType].label}`}
                    </p>
                  </Link>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-border pt-3">
                    <span className="text-xs text-ink-500">{formattedDate}</span>
                    <div className="flex items-center gap-2">
                      {isTerminal && (
                        <button
                          type="button"
                          onClick={() => handleReorder(order)}
                          className="inline-flex items-center gap-1 rounded-pill border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 transition-colors hover:bg-brand-100"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Recommander</span>
                        </button>
                      )}
                      <Link
                        href={href}
                        className="inline-flex items-center gap-1 hover:text-brand-600"
                      >
                        <PriceTag amountFcfa={order.priceFcfa} size="md" />
                        <ChevronRight className="h-4 w-4 text-ink-400" />
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </ClientWebShell>
  );
}

export default function ClientHistoryPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/historique">
      <ClientHistoryContent />
    </ClientAuthGate>
  );
}
