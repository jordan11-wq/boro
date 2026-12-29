'use client';

import { formatCiPhone, formatFcfa } from '@boro/core';
import { Button, Card, PriceTag, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Banknote, Download, Wallet } from 'lucide-react';
import { useState } from 'react';

import { AdminKpiStrip, AdminShell } from '@/components/AdminShell';
import { downloadCsv } from '@/lib/csv';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminFinancesPage() {
  const data = useAdminData();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<string | null>(null);

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => data.orders.listOrders(),
  });

  const { data: drivers = [] } = useQuery({
    queryKey: ['admin-drivers'],
    queryFn: () => data.drivers.listDrivers(),
  });

  const settleDriverCodMutation = useMutation({
    mutationFn: ({ driverId, amount }: { driverId: string; amount: number }) =>
      data.wallet.settleCodDebt(driverId, amount),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
      setMessage('Reversement COD livreur encaissé et comptabilisé dans le grand livre.');
    },
  });

  const validOrders = orders.filter((o) => o.status !== 'annule' && o.status !== 'echec');
  const totalCa = validOrders.reduce((s, o) => s + o.priceFcfa, 0);
  const totalCommissions = validOrders.reduce((s, o) => s + o.commissionFcfa, 0);
  const totalDriverCodDebt = drivers.reduce((s, d) => s + d.codDebtFcfa, 0);
  const totalSellerPayable = orders
    .filter((o) => o.status === 'livre' && o.codAmountFcfa > 0)
    .reduce((s, o) => s + Math.max(0, o.codAmountFcfa - o.codFeeFcfa), 0);
  const totalDriverWallets = drivers.reduce((s, d) => s + d.walletBalanceFcfa, 0);

  const financeKpis = [
    {
      label: 'Chiffre d’affaires',
      value: formatFcfa(totalCa),
      delta: `${validOrders.length} courses`,
      deltaPositive: true,
      sublabel: 'Hors annulées / échecs',
      icon: <Wallet className="h-5 w-5" />,
    },
    {
      label: 'Commissions FastLivrô',
      value: formatFcfa(totalCommissions),
      delta: '18 %',
      deltaPositive: true,
      sublabel: 'Revenu net plateforme',
      icon: <Banknote className="h-5 w-5" />,
    },
    {
      label: 'Encaissements dus',
      value: formatFcfa(totalDriverCodDebt),
      sublabel: 'À reverser par les livreurs',
      icon: <Banknote className="h-5 w-5" />,
    },
    {
      label: 'À reverser vendeurs',
      value: formatFcfa(totalSellerPayable),
      sublabel: 'Sous 24 h (comptes pro)',
      icon: <Wallet className="h-5 w-5" />,
    },
    {
      label: 'Soldes portefeuilles',
      value: formatFcfa(totalDriverWallets),
      sublabel: 'Disponibles retrait livreurs',
      icon: <Wallet className="h-5 w-5" />,
    },
  ];

  const handleExportCsv = () => {
    downloadCsv(
      'boro-finances-comptabilite.csv',
      ['Livreur', 'Téléphone', 'Opérateur', 'Solde portefeuille FCFA', 'Dette COD FCFA', 'Caution FCFA'],
      drivers.map((d) => [
        d.fullName,
        formatCiPhone(d.phone),
        d.momoOperator,
        d.walletBalanceFcfa,
        d.codDebtFcfa,
        d.depositFcfa,
      ]),
    );
  };

  return (
    <AdminShell
      active="finances"
      title="Finances & grand livre"
      breadcrumb="Comptable · Partie double"
      headerAction={
        <Button variant="dark" leftIcon={<Download className="h-4 w-4" />} onClick={handleExportCsv}>
          Export CSV comptable
        </Button>
      }
    >
      <AdminKpiStrip items={financeKpis} />

      {message && (
        <p className="rounded-2xl bg-status-success-bg px-4 py-3 text-sm font-bold text-status-success-fg">
          {message}
        </p>
      )}

      <Card padding="lg" className="space-y-4">
        <h2 className="text-base font-extrabold text-ink-950">
          Portefeuilles &amp; encaissements livreurs (COD)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[660px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                <th className="pb-3">Livreur</th>
                <th className="pb-3">Compte Mobile Money</th>
                <th className="pb-3">Portefeuille</th>
                <th className="pb-3">Dette COD</th>
                <th className="pb-3">Statut COD</th>
                <th className="pb-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {drivers.map((d) => (
                <tr key={d.id}>
                  <td className="py-4 font-bold text-ink-950">{d.fullName}</td>
                  <td className="py-4 text-ink-700">
                    {d.momoOperator} · {formatCiPhone(d.momoNumber)}
                  </td>
                  <td className="py-4">
                    <PriceTag amountFcfa={d.walletBalanceFcfa} size="sm" />
                  </td>
                  <td className="py-4">
                    <PriceTag amountFcfa={d.codDebtFcfa} size="sm" accent={d.codDebtFcfa > 0} />
                  </td>
                  <td className="py-4">
                    <StatusBadge
                      label={d.codDebtFcfa > 0 ? 'À encaisser' : 'Soldé'}
                      tone={d.codDebtFcfa > 0 ? 'warning' : 'success'}
                    />
                  </td>
                  <td className="py-4">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={d.codDebtFcfa === 0 || settleDriverCodMutation.isPending}
                      onClick={() =>
                        settleDriverCodMutation.mutate({ driverId: d.id, amount: d.codDebtFcfa })
                      }
                    >
                      Solder COD
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminShell>
  );
}
