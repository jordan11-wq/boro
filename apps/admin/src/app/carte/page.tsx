'use client';

import { isTerminalOrderStatus } from '@boro/core';
import { Card, MapView, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminMapPage() {
  const data = useAdminData();

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => data.orders.listOrders(),
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: () => data.drivers.listDrivers(),
  });

  const activeOrders = orders.filter((o) => !isTerminalOrderStatus(o.status));
  const onlineDrivers = drivers.filter((d) => d.status === 'valide' && d.isOnline);

  return (
    <AdminShell active="carte" title="Carte en direct · Abidjan" breadcrumb="Dispatch flotte live">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_380px]">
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
          heightClassName="min-h-[580px]"
          trafficBadge={`${onlineDrivers.length} livreurs en ligne · ${activeOrders.length} courses actives`}
        />

        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">
            Courses actives ({activeOrders.length})
          </h2>
          <div className="max-h-[520px] space-y-3 overflow-y-auto pr-1">
            {activeOrders.map((unit) => (
              <Link
                key={unit.id}
                href={`/commandes/${unit.publicRef}`}
                className="block space-y-1.5 rounded-2xl border border-surface-border bg-surface-subtle p-3.5 transition-colors hover:border-brand-300"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink-950 tabular-nums">
                    #{unit.publicRef}
                  </span>
                  <StatusBadge status={unit.status} />
                </div>
                <p className="text-sm font-bold text-ink-950">
                  {unit.driverName ?? 'Sans livreur (dispatch requis)'}
                </p>
                <p className="text-xs text-ink-500">
                  {unit.pickup.commune} → {unit.dropoff.commune}
                </p>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </AdminShell>
  );
}
