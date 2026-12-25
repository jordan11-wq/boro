'use client';

import { ACCOUNT_TYPE_LABELS, formatCiPhone } from '@boro/core';
import { Button, Card, PriceTag, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

export default function AdminClientDetailPage() {
  const params = useParams<{ id?: string | string[] }>();
  const clientId = Array.isArray(params?.id) ? (params.id[0] ?? '') : (params?.id ?? '');
  const data = useAdminData();

  const { data: client, isLoading } = useQuery({
    queryKey: ['admin-client', clientId],
    queryFn: () => data.admin.getClient(clientId),
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['admin-client-orders', clientId],
    queryFn: () => data.orders.listOrders({ clientId }),
  });

  if (isLoading || !client) {
    return (
      <AdminShell active="clients" breadcrumb="Clients → Fiche" title={`Client #${clientId}`}>
        <Card padding="lg">
          <p className="text-sm text-ink-500">
            {isLoading ? 'Chargement de la fiche client…' : 'Client introuvable.'}
          </p>
        </Card>
      </AdminShell>
    );
  }

  const totalCod = orders
    .filter((o) => o.status === 'livre')
    .reduce((sum, o) => sum + o.codAmountFcfa, 0);

  return (
    <AdminShell
      active="clients"
      breadcrumb="Clients → Fiche"
      title={`${client.fullName} (#${client.id})`}
      headerAction={
        <Link href="/clients">
          <Button variant="secondary">← Retour clients</Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card padding="lg" className="space-y-3">
          <StatusBadge
            label={`Compte ${ACCOUNT_TYPE_LABELS[client.accountType]}`}
            tone={client.accountType === 'professionnel' ? 'info' : 'success'}
          />
          <h2 className="text-xl font-extrabold text-ink-950">{client.fullName}</h2>
          <p className="text-sm text-ink-500 tabular-nums">{formatCiPhone(client.phone)}</p>
          <p className="text-sm font-semibold text-ink-700">
            {client.shopName ? `${client.shopName} · ` : ''}
            {client.commune}
          </p>
        </Card>
        <Card padding="lg" className="space-y-2">
          <p className="text-xs font-semibold text-ink-500">Total courses commandées</p>
          <p className="text-3xl font-extrabold tabular-nums">{orders.length}</p>
        </Card>
        <Card padding="lg" className="space-y-2">
          <p className="text-xs font-semibold text-ink-500">Encaissements COD livrés</p>
          <PriceTag amountFcfa={totalCod} size="xl" accent />
        </Card>
      </div>

      <Card padding="lg" className="space-y-4">
        <h3 className="text-base font-extrabold text-ink-950">Historique des courses</h3>
        <div className="divide-y divide-surface-border">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/commandes/${order.publicRef}`}
              className="flex items-center justify-between py-3 hover:bg-surface-muted/60"
            >
              <div>
                <p className="text-sm font-bold text-ink-950">
                  #{order.publicRef} · {order.pickup.commune} → {order.dropoff.commune}
                </p>
                <p className="text-xs text-ink-500">
                  Livreur : {order.driverName ?? 'Non attribué'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={order.status} />
                <PriceTag amountFcfa={order.priceFcfa} size="sm" />
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </AdminShell>
  );
}
