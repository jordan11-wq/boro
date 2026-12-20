'use client';

import { isTerminalOrderStatus } from '@boro/core';
import { Card, EmptyState, PriceTag, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { Clock } from 'lucide-react';
import Link from 'next/link';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

export default function DriverHistoryPage() {
  const data = useDriverData();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['driver-orders', activeDriverId],
    queryFn: () => data.orders.listOrders({ driverId: activeDriverId }),
  });

  return (
    <DriverWebShell
      active="historique"
      pageTitle="Historique des courses"
      pageSubtitle="Vos livraisons effectuées et gains nets crédités."
    >
      {isLoading ? (
        <Card padding="lg">
          <p className="text-sm text-ink-500">Chargement de votre historique…</p>
        </Card>
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Clock className="h-7 w-7" />}
          title="Aucune course enregistrée"
          description="Acceptez votre première proposition depuis le cockpit pour voir vos courses ici."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {orders.map((trip) => {
            const href = !isTerminalOrderStatus(trip.status)
              ? `/course?id=${trip.publicRef}`
              : `/course/fin?id=${trip.publicRef}`;
            return (
              <Link key={trip.id} href={href} className="block">
                <Card
                  padding="lg"
                  className="h-full space-y-3 transition-all hover:border-brand-300 hover:shadow-elevated"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-ink-500 tabular-nums">
                      #{trip.publicRef}
                    </span>
                    <StatusBadge status={trip.status} />
                  </div>
                  <p className="text-base font-extrabold text-ink-950">
                    {trip.pickup.commune} → {trip.dropoff.commune}
                  </p>
                  <div className="flex items-center justify-between border-t border-surface-border pt-3">
                    <span className="text-xs text-ink-500">
                      {new Date(trip.createdAt).toLocaleString('fr-CI', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <PriceTag amountFcfa={trip.driverEarningFcfa} showSign size="md" accent />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </DriverWebShell>
  );
}
