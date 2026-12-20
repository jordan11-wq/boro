'use client';

import { formatFcfa } from '@boro/core';
import { Card, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminSupportPage() {
  const data = useAdminData();

  const { data: reports = [] } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => data.admin.listReports(),
  });

  return (
    <AdminShell active="support" title="Support & litiges" breadcrumb="Support · SLA 24 h">
      <Card padding="lg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                <th className="pb-3">Ticket</th>
                <th className="pb-3">Commande</th>
                <th className="pb-3">Déclarant</th>
                <th className="pb-3">Catégorie</th>
                <th className="pb-3">Remboursement</th>
                <th className="pb-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {reports.map((t) => (
                <tr key={t.id} className="hover:bg-surface-muted/60">
                  <td className="py-4 font-bold text-ink-950">
                    <Link href={`/support/${t.id}`} className="hover:text-brand-500">
                      #{t.id}
                    </Link>
                  </td>
                  <td className="py-4 font-semibold text-brand-500">
                    <Link href={`/commandes/${t.orderRef}`}>#{t.orderRef}</Link>
                  </td>
                  <td className="py-4">{t.reporterName}</td>
                  <td className="py-4 text-ink-700">{t.category}</td>
                  <td className="py-4 font-semibold tabular-nums">
                    {t.refundFcfa > 0 ? formatFcfa(t.refundFcfa) : '—'}
                  </td>
                  <td className="py-4">
                    <StatusBadge
                      label={t.status === 'resolu' ? 'Résolu' : 'Ouvert'}
                      tone={t.status === 'resolu' ? 'success' : 'danger'}
                    />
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
