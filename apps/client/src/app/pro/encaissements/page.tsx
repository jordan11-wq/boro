'use client';

import { DEFAULT_COD_FEE_FCFA, formatFcfa } from '@boro/core';
import { Card, PriceTag, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';

function ClientProCodContent() {
  const data = useClientData();
  const { data: session } = useClientSession();
  const clientId = session?.user.id ?? '';

  const { data: orders = [] } = useQuery({
    queryKey: ['client-orders', clientId],
    queryFn: () => data.orders.listOrders({ clientId }),
    enabled: Boolean(clientId),
  });

  const codOrders = orders.filter((o) => o.codAmountFcfa > 0);
  const pendingPayout = codOrders
    .filter((o) => o.status !== 'annule' && o.status !== 'echec' && o.status !== 'livre')
    .reduce((sum, o) => sum + Math.max(0, o.codAmountFcfa - o.codFeeFcfa), 0);
  const settledTotal = codOrders
    .filter((o) => o.status === 'livre')
    .reduce((sum, o) => sum + Math.max(0, o.codAmountFcfa - o.codFeeFcfa), 0);

  return (
    <ClientWebShell
      active="pro"
      pageTitle="Encaissements à la livraison"
      pageSubtitle="Suivez les montants encaissés chez vos clients et vos reversements sous 24 h."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card padding="lg">
            <p className="text-xs font-semibold text-ink-500">En attente de reversement (24 h)</p>
            <div className="mt-2">
              <PriceTag amountFcfa={pendingPayout} size="xl" accent />
            </div>
          </Card>
          <Card padding="lg">
            <p className="text-xs font-semibold text-ink-500">Reversés (courses livrées)</p>
            <div className="mt-2">
              <PriceTag amountFcfa={settledTotal} size="xl" />
            </div>
          </Card>
          <Card padding="lg">
            <p className="text-xs font-semibold text-ink-500">Frais d&apos;encaissement</p>
            <p className="mt-2 text-2xl font-extrabold text-ink-950">
              {formatFcfa(DEFAULT_COD_FEE_FCFA)} / colis
            </p>
          </Card>
        </div>

        <Card padding="lg">
          {codOrders.length === 0 ? (
            <p className="py-6 text-sm text-ink-500">
              Aucune course avec encaissement à la livraison pour le moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                    <th className="pb-3">Course</th>
                    <th className="pb-3">Destinataire</th>
                    <th className="pb-3">Commune</th>
                    <th className="pb-3">Montant encaissé</th>
                    <th className="pb-3">Frais</th>
                    <th className="pb-3">Reversement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {codOrders.map((item) => {
                    const isPaid = item.status === 'livre';
                    return (
                      <tr key={item.id}>
                        <td className="py-4 font-bold tabular-nums">
                          <Link
                            href={`/historique/detail?id=${item.publicRef}`}
                            className="text-brand-600 hover:underline"
                          >
                            #{item.publicRef}
                          </Link>
                        </td>
                        <td className="py-4 font-semibold text-ink-950">{item.dropoff.contactName}</td>
                        <td className="py-4 text-ink-700">{item.dropoff.commune}</td>
                        <td className="py-4">
                          <PriceTag amountFcfa={item.codAmountFcfa} size="sm" />
                        </td>
                        <td className="py-4 text-ink-500 tabular-nums">
                          {formatFcfa(item.codFeeFcfa)}
                        </td>
                        <td className="py-4">
                          <StatusBadge
                            label={isPaid ? 'Reversé' : 'Sous 24 h'}
                            tone={isPaid ? 'success' : 'warning'}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </ClientWebShell>
  );
}

export default function ClientProCodPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/pro/encaissements">
      <ClientProCodContent />
    </ClientAuthGate>
  );
}
