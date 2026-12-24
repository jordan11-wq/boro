'use client';

import {
  DRIVER_STATUSES,
  DRIVER_STATUS_LABELS,
  formatCiPhone,
  type DriverStatus,
} from '@boro/core';
import { Button, Card, MotoIcon, PriceTag, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Clock, Download, Users, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

import { AdminKpiStrip, AdminShell } from '@/components/AdminShell';
import { downloadCsv } from '@/lib/csv';
import { useAdminData } from '@/providers/AdminProviders';

const ZONES = ['Marcory', 'Treichville', 'Koumassi', 'Port-Bouët', 'Cocody', 'Yopougon', 'Adjamé'];

export default function AdminDriversPage() {
  const data = useAdminData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<DriverStatus | 'all'>('all');
  const [zoneFilter, setZoneFilter] = useState<string>('all');

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: () => data.drivers.listDrivers(),
  });

  const filtered = drivers.filter((d) => {
    if (statusFilter !== 'all' && d.status !== statusFilter) return false;
    if (zoneFilter !== 'all' && d.commune !== zoneFilter) return false;
    const q = search.trim().toLowerCase();
    if (q) {
      const hay = `${d.fullName} ${d.phone} ${d.plate} ${d.vehicleBrand} ${d.commune}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const validatedCount = drivers.filter((d) => d.status === 'valide').length;
  const onlineCount = drivers.filter((d) => d.status === 'valide' && d.isOnline).length;
  const pendingCount = drivers.filter((d) => d.status === 'en_attente').length;
  const suspendedCount = drivers.filter(
    (d) => d.status === 'suspendu' || d.status === 'refuse',
  ).length;

  const kpis = [
    {
      label: 'Total livreurs',
      value: String(drivers.length),
      delta: 'Abidjan',
      deltaPositive: true,
      sublabel: 'Inscrits',
      icon: <Users className="h-5 w-5" />,
    },
    {
      label: 'Validés actifs',
      value: String(validatedCount),
      deltaPositive: true,
      sublabel: 'Comptes vérifiés KYC',
      icon: <CheckCircle2 className="h-5 w-5" />,
    },
    {
      label: 'En ligne GPS',
      value: String(onlineCount),
      deltaPositive: true,
      sublabel: 'Disponibles maintenant',
      icon: <MotoIcon className="h-5 w-5" />,
    },
    {
      label: 'En attente KYC',
      value: String(pendingCount),
      delta: pendingCount > 0 ? 'À vérifier' : 'À jour',
      deltaPositive: pendingCount === 0,
      sublabel: 'Dossiers complets',
      icon: <Clock className="h-5 w-5" />,
    },
    {
      label: 'Refusés / Suspendus',
      value: String(suspendedCount),
      deltaPositive: true,
      sublabel: 'Hors dispatch',
      icon: <XCircle className="h-5 w-5" />,
    },
  ];

  const handleExport = () => {
    downloadCsv(
      'boro-livreurs-abidjan.csv',
      ['ID', 'Nom', 'Téléphone', 'Véhicule', 'Plaque', 'Commune', 'Courses', 'Solde FCFA', 'Statut'],
      filtered.map((d) => [
        d.id,
        d.fullName,
        formatCiPhone(d.phone),
        d.vehicleBrand,
        d.plate,
        d.commune,
        d.deliveriesCount,
        d.walletBalanceFcfa,
        DRIVER_STATUS_LABELS[d.status],
      ]),
    );
  };

  return (
    <AdminShell
      active="livreurs"
      title="Livreurs"
      searchPlaceholder="Rechercher nom, téléphone, plaque…"
      searchValue={search}
      onSearchChange={setSearch}
      headerAction={
        <Link href="/livreurs/en-attente">
          <Button variant="primary" leftIcon={<Clock className="h-4 w-4" />}>
            Dossiers en attente ({pendingCount})
          </Button>
        </Link>
      }
    >
      <AdminKpiStrip items={kpis} />

      <Card padding="lg" className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Statut livreur"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as DriverStatus | 'all')}
              className="min-h-[44px] rounded-xl border border-surface-border bg-surface-muted px-4 text-sm font-semibold"
            >
              <option value="all">Tous les statuts</option>
              {DRIVER_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {DRIVER_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
            <select
              aria-label="Commune"
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="min-h-[44px] rounded-xl border border-surface-border bg-surface-muted px-4 text-sm font-semibold"
            >
              <option value="all">Toutes les zones</option>
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </div>
          <Button
            variant="secondary"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={handleExport}
          >
            Exporter CSV ({filtered.length})
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                <th className="pb-3">Livreur</th>
                <th className="pb-3">Contact</th>
                <th className="pb-3">Véhicule</th>
                <th className="pb-3">Courses</th>
                <th className="pb-3">Acceptation</th>
                <th className="pb-3">Solde portefeuille</th>
                <th className="pb-3">Statut</th>
                <th className="pb-3">Zone</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filtered.map((driver) => (
                <tr key={driver.id} className="hover:bg-surface-muted/60">
                  <td className="py-4">
                    <Link href={`/livreurs/${driver.id}`} className="flex items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-700">
                        {driver.fullName.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="font-bold text-ink-950 hover:text-brand-500">
                          {driver.fullName}
                        </p>
                        <p className="text-xs text-ink-500">
                          #{driver.id} · {driver.isOnline ? 'En ligne' : 'Hors ligne'}
                        </p>
                      </div>
                    </Link>
                  </td>
                  <td className="py-4 font-semibold text-ink-950 tabular-nums">
                    {formatCiPhone(driver.phone)}
                  </td>
                  <td className="py-4">
                    <p className="font-semibold text-ink-950">{driver.vehicleBrand}</p>
                    <p className="text-xs text-ink-500">{driver.plate}</p>
                  </td>
                  <td className="py-4 font-bold tabular-nums">{driver.deliveriesCount}</td>
                  <td className="py-4 font-semibold text-ink-700 tabular-nums">
                    {driver.acceptanceRate} %
                  </td>
                  <td className="py-4">
                    <PriceTag amountFcfa={driver.walletBalanceFcfa} size="sm" />
                  </td>
                  <td className="py-4">
                    <StatusBadge
                      label={DRIVER_STATUS_LABELS[driver.status]}
                      tone={
                        driver.status === 'valide'
                          ? 'success'
                          : driver.status === 'en_attente'
                            ? 'warning'
                            : 'danger'
                      }
                    />
                  </td>
                  <td className="py-4 text-ink-700">{driver.commune}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminShell>
  );
}
