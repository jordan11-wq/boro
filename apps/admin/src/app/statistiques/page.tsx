import { Card, PriceTag, RevenueAreaChart, WeeklyBarChart } from '@boro/ui';
import { BarChart3, Clock, TrendingUp, Users } from 'lucide-react';

import { AdminKpiStrip, AdminShell } from '@/components/AdminShell';

const STATS_KPIS = [
  { label: 'Courses / jour (moy.)', value: '142', delta: '+18 %', deltaPositive: true, sublabel: '30 derniers jours', icon: <BarChart3 className="h-5 w-5" /> },
  { label: 'Prise en charge', value: '1 min 34 s', delta: 'Objectif < 2 min', deltaPositive: true, sublabel: 'Temps médian', icon: <Clock className="h-5 w-5" /> },
  { label: 'Taux d’annulation', value: '4,1 %', delta: '-1,2 %', deltaPositive: true, sublabel: 'En baisse', icon: <TrendingUp className="h-5 w-5" /> },
  { label: 'Taux de réachat Pro', value: '68 %', delta: '+7 %', deltaPositive: true, sublabel: 'Vendeurs actifs', icon: <Users className="h-5 w-5" /> },
];

const SERIES = [
  { label: 'Lun', orders: 102, revenueFcfa: 215000 },
  { label: 'Mar', orders: 124, revenueFcfa: 258000 },
  { label: 'Mer', orders: 112, revenueFcfa: 232000 },
  { label: 'Jeu', orders: 138, revenueFcfa: 289000 },
  { label: 'Ven', orders: 145, revenueFcfa: 304000 },
  { label: 'Sam', orders: 131, revenueFcfa: 274000 },
  { label: 'Dim', orders: 148, revenueFcfa: 312400 },
];

const COMMISSIONS = [
  { label: 'Lun', amountFcfa: 38700 },
  { label: 'Mar', amountFcfa: 46440 },
  { label: 'Mer', amountFcfa: 41760 },
  { label: 'Jeu', amountFcfa: 52020 },
  { label: 'Ven', amountFcfa: 54720, highlight: true },
  { label: 'Sam', amountFcfa: 49320 },
  { label: 'Dim', amountFcfa: 56232 },
];

export default function AdminStatsPage() {
  return (
    <AdminShell active="statistiques" title="Statistiques & pilotage" breadcrumb="Super-admin · KPIs Abidjan">
      <AdminKpiStrip items={STATS_KPIS} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Chiffre d&apos;affaires (7 jours)</h2>
          <RevenueAreaChart data={SERIES} />
        </Card>

        <Card padding="lg" className="space-y-4">
          <h2 className="text-base font-extrabold text-ink-950">Commissions nettes Bôrô (18 %)</h2>
          <WeeklyBarChart data={COMMISSIONS} />
        </Card>
      </div>

      <Card padding="lg" className="space-y-4">
        <h2 className="text-base font-extrabold text-ink-950">Meilleurs livreurs de la semaine</h2>
        <div className="divide-y divide-surface-border">
          {[
            { name: 'Kouassi Konan', trips: 48, rating: '4,9', revenueFcfa: 78500 },
            { name: 'Bakayoko Ibrahim', trips: 36, rating: '4,8', revenueFcfa: 59400 },
          ].map((d) => (
            <div key={d.name} className="flex items-center justify-between py-3.5 text-sm">
              <div>
                <p className="font-bold text-ink-950">{d.name}</p>
                <p className="text-xs text-ink-500">{d.trips} courses · Note {d.rating}/5</p>
              </div>
              <PriceTag amountFcfa={d.revenueFcfa} size="md" accent />
            </div>
          ))}
        </div>
      </Card>
    </AdminShell>
  );
}
