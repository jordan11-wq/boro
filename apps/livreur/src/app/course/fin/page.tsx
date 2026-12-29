'use client';

import { formatFcfa } from '@boro/core';
import { BigButton, Card, PriceTag, StarRating, StatusBadge } from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';

function DriverCourseEndContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? '';
  const data = useDriverData();

  const { data: order } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
    enabled: Boolean(orderId),
  });

  const driverEarning = order?.driverEarningFcfa ?? 0;
  const commission = order?.commissionFcfa ?? 0;

  return (
    <DriverWebShell
      active="course"
      pageTitle={`Course #${order?.publicRef ?? orderId} terminée`}
      pageSubtitle="Gain net crédité automatiquement sur votre portefeuille."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card variant="elevated" padding="lg" className="flex flex-col items-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-status-success-bg text-status-success-fg">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <div className="mt-3">
            <StatusBadge status={order?.status ?? 'livre'} />
          </div>
          <p className="mt-3 text-sm font-medium text-ink-500">
            Gain net crédité (#{order?.publicRef ?? orderId})
          </p>
          <div className="mt-1">
            <PriceTag amountFcfa={driverEarning} showSign size="xl" accent />
          </div>
          <p className="mt-2 text-xs text-ink-500">
            Commission FastLivrô : {formatFcfa(commission)}
            {order?.tipFcfa ? ` · Pourboire client : +${formatFcfa(order.tipFcfa)}` : ''}
          </p>
        </Card>

        <Card padding="lg" className="flex flex-col justify-between space-y-5 text-center">
          <div className="flex flex-col items-center space-y-2 pt-4">
            <p className="text-base font-extrabold text-ink-950">Note reçue du client</p>
            {order?.clientRating ? (
              <StarRating value={order.clientRating} readOnly />
            ) : (
              <p className="text-sm text-ink-500">En attente d&apos;évaluation par le client.</p>
            )}
          </div>

          <Link href="/" className="block">
            <BigButton variant="primary">Retourner au cockpit en ligne</BigButton>
          </Link>
        </Card>
      </div>
    </DriverWebShell>
  );
}

export default function DriverCourseFinishPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <DriverCourseEndContent />
    </Suspense>
  );
}
