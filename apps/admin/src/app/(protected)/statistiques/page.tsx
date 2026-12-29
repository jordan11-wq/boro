'use client';

import { formatFcfa } from '@boro/core';
import { Card, EmptyState, PriceTag, RevenueAreaChart, WeeklyBarChart } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Clock, TrendingUp, Users } from 'lucide-react';
import { useMemo } from 'react';

import { AdminKpiStrip, AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

const DAY_LABELS = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'] as const;

export default function AdminStatsPage() {
  const data = useAdminData();

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => data.orders.listOrders(),
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: () => data.drivers.listDrivers(),
  });

  const { data: clients = [] } = useQuery({
    queryKey: ['admin-clients'],
    queryFn: () => data.admin.listClients(),
  });

  const stats = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'annule' && o.status !== 'echec');
    const cancelledOrders = orders.filter((o) => o.status === 'annule' || o.status === 'echec');
    const deliveredOrders = orders.filter((o) => o.status === 'livre');
    const cancelRate =
      orders.length > 0 ? ((cancelledOrders.length / orders.length) * 100).toFixed(1) : '0,0';
    const proClients = clients.filter((c) => c.accountType === 'professionnel').length;

    const today = new Date();
    const buckets: Array<{
      key: string;
      label: string;
      orders: number;
      revenueFcfa: number;
      commissionFcfa: number;
    }> = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - offset);
      buckets.push({
        key: d.toISOString().slice(0, 10),
        label: DAY_LABELS[d.getDay()] ?? 'Jour',
        orders: 0,
        revenueFcfa: 0,
        commissionFcfa: 0,
      });
    }
    const byKey = new Map(buckets.map((b) => [b.key, b]));
    for (const order of validOrders) {
      const bucket = byKey.get(order.createdAt.slice(0, 10));
      if (bucket) {
        bucket.orders += 1;
        bucket.revenueFcfa += order.priceFcfa;
        bucket.commissionFcfa += order.commissionFcfa;
      }
    }

    const maxComm = Math.max(...buckets.map((b) => b.commissionFcfa));

    const driverEarnings = new Map<string, { trips: number; revenueFcfa: number }>();
    for (const order of deliveredOrders) {
      if (!order.driverId) continue;
      const cur = driverEarnings.get(order.driverId) ?? { trips: 0, revenueFcfa: 0 };
      cur.trips += 1;
      cur.revenueFcfa += order.driverEarningFcfa;
      driverEarnings.set(order.driverId, cur);
    }

    const topDrivers = drivers
      .filter((d) => d.status === 'valide')
      .map((d) => {
        const agg = driverEarnings.get(d.id) ?? { trips: d.deliveriesCount, revenueFcfa: 0 };
        return {
          id: d.id,
          name: d.fullName,
          trips: agg.trips,
          rating: d.ratingAvg.toFixed(1).replace('.', ','),
          revenueFcfa: agg.revenueFcfa,
        };
      })
      .sort((a, b) => b.revenueFcfa - a.revenueFcfa || b.trips - a.trips)
      .slice(0, 5);

    const totalRevenueFcfa = validOrders.reduce((s, o) => s + o.priceFcfa, 0);

    return {
      kpis: [
        {
          label: 'Courses enregistrées',
          value: `${orders.length}`,
          delta: `${deliveredOrders.length} livrées`,
          deltaPositive: true,
          sublabel: 'Historique complet',
          icon: <BarChart3 className="h-5 w-5" />,
        },
        {
          label: 'Chiffre d’affaires',
          value: formatFcfa(totalRevenueFcfa),
          delta: `${validOrders.length} courses valides`,
          deltaPositive: true,
          sublabel: 'Hors annulations / échecs',
          icon: <Clock className="h-5 w-5" />,
        },
        {
          label: 'Taux d’annulation / échec',
          value: `${cancelRate.replace('.', ',')} %`,
          delta: `${cancelledOrders.length} course(s)`,
          deltaPositive: Number(cancelRate) < 10,
          sublabel: 'Objectif < 10 %',
          icon: <TrendingUp className="h-5 w-5" />,
        },
        {
          label: 'Comptes clients',
          value: `${clients.length}`,
          delta: `${proClients} pro`,
          deltaPositive: true,
          sublabel: 'Clients inscrits',
          icon: <Users className="h-5 w-5" />,
        },
      ],
      revenueSeries: buckets.map(({ label, orders: count, revenueFcfa }) => ({
        label,
        orders: count,
        revenueFcfa,
      })),
      commissionSeries: buckets.map(({ label, commissionFcfa }) => ({
        label,
        amountFcfa: commissionFcfa,
        highlight: maxComm > 0 && commissionFcfa === maxComm,
      })),
      topDrivers,
    };
  }, [orders, drivers, clients]);

  return (
    <AdminShell
      active="statistiques"
      title="Statistiques & pilotage"
      breadcrumb="Super-admin · KPIs Abidjan"
    >
      <AdminKpiStrip items={stats.kpis} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Chiffre d&apos;affaires (7 jours)</h2>
          <RevenueAreaChart data={stats.revenueSeries} />
        </Card>

        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Commissions nettes FastLivrô (18 %)</h2>
          <WeeklyBarChart data={stats.commissionSeries} />
        </Card>
      </div>

      <Card padding="lg" className="space-y-4">
        <h2 className="text-base font-extrabold text-ink-950">Meilleurs livreurs validés</h2>
        {stats.topDrivers.length === 0 ? (
          <EmptyState
            title="Aucun livreur validé"
            description="Les performances apparaîtront dès les premières livraisons terminées."
          />
        ) : (
          <div className="divide-y divide-surface-border">
            {stats.topDrivers.map((d) => (
              <div key={d.id} className="flex items-center justify-between py-3.5 text-sm">
                <div>
                  <p className="font-bold text-ink-950">{d.name}</p>
                  <p className="text-xs text-ink-500">
                    {d.trips} course{d.trips > 1 ? 's' : ''} · Note {d.rating}/5
                  </p>
                </div>
                <PriceTag amountFcfa={d.revenueFcfa} size="md" accent />
              </div>
            ))}
          </div>
        )}
      </Card>
    </AdminShell>
  );
}
