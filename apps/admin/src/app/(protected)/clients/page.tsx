'use client';

import { ACCOUNT_TYPE_LABELS, formatCiPhone } from '@boro/core';
import { Card, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminClientsPage() {
  const data = useAdminData();
  const [search, setSearch] = useState('');

  const { data: clients = [] } = useQuery({
    queryKey: ['admin-clients', search],
    queryFn: () => data.admin.listClients(search),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => data.orders.listOrders(),
  });

  return (
    <AdminShell
      active="clients"
      title="Clients & vendeurs pro"
      searchPlaceholder="Rechercher un client, boutique, téléphone…"
      searchValue={search}
      onSearchChange={setSearch}
    >
      <Card padding="lg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                <th className="pb-3">Client</th>
                <th className="pb-3">Téléphone</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Boutique</th>
                <th className="pb-3">Commune</th>
                <th className="pb-3">Courses</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {clients.map((client) => {
                const count = orders.filter((o) => o.clientId === client.id).length;
                return (
                  <tr key={client.id} className="hover:bg-surface-muted/60">
                    <td className="py-4 font-bold text-ink-950">
                      <Link href={`/clients/${client.id}`} className="hover:text-brand-500">
                        {client.fullName}
                      </Link>
                    </td>
                    <td className="py-4 text-ink-700 tabular-nums">
                      {formatCiPhone(client.phone)}
                    </td>
                    <td className="py-4">
                      <StatusBadge
                        label={ACCOUNT_TYPE_LABELS[client.accountType]}
                        tone={client.accountType === 'professionnel' ? 'info' : 'success'}
                        showDot={false}
                      />
                    </td>
                    <td className="py-4 text-ink-700">{client.shopName ?? '—'}</td>
                    <td className="py-4 text-ink-700">{client.commune}</td>
                    <td className="py-4 font-extrabold tabular-nums">{count}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </AdminShell>
  );
}
