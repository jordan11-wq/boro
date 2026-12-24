'use client';

import { formatFcfa } from '@boro/core';
import { BigButton, Card, MapView, Spinner, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';

import { ClientAuthGate } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';

const TIP_OPTIONS = [200, 500, 1000] as const;

function SearchOrderContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? '';
  const data = useClientData();
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
    enabled: Boolean(orderId),
    refetchInterval: 2000,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (order && order.status !== 'en_attente' && order.status !== 'annule' && order.status !== 'echec') {
      router.replace(`/course?id=${order.publicRef}`);
    }
  }, [order, router]);

  const elapsedLabel = `${String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:${String(elapsedSec % 60).padStart(2, '0')}`;

  const tipMutation = useMutation({
    mutationFn: (amount: number) => data.orders.addTip(orderId, amount),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['client-orders'] });
      setFeedback(`Pourboire ajouté ! Bonus total actuel : ${formatFcfa(updated.tipFcfa)}.`);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: () => data.orders.cancelOrder(orderId, 'Annulée par le client pendant la recherche'),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['client-orders'] });
      router.push('/historique');
    },
    onError: (err) => {
      setFeedback(err instanceof Error ? err.message : 'Annulation impossible.');
    },
  });

  const pickupLabel = order ? `${order.pickup.commune}` : 'Yopougon';
  const dropoffLabel = order ? `${order.dropoff.commune}` : 'Niangon Nord';

  return (
    <ClientWebShell active="accueil" fullBleed>
      <div className="grid min-h-[calc(100vh-64px)] grid-cols-1 lg:grid-cols-[440px_1fr]">
        <section className="order-2 flex flex-col justify-between border-r border-surface-border bg-surface p-6 lg:order-1">
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-extrabold text-ink-950">Recherche de livreur</h1>
              <StatusBadge status={order?.status ?? 'en_attente'} />
            </div>

            <Card variant="muted" padding="lg" className="flex flex-col items-center text-center">
              <Spinner size="lg" label="Recherche d'un livreur proche" />
              <h2 className="mt-4 text-xl font-extrabold text-ink-950">
                {isLoading ? 'Chargement de la course…' : 'On cherche un livreur…'}
              </h2>
              <p className="mt-1.5 text-sm text-ink-500">
                Commande <strong className="text-ink-950">#{order?.publicRef ?? orderId}</strong> ·
                Envoyée aux livreurs disponibles près de {pickupLabel}.
              </p>
              <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-pill bg-emerald-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700">
                <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                <span>Temps réel actif · {elapsedLabel}</span>
              </p>

              {order && (
                <p className="mt-2 text-xs font-bold text-ink-700 tabular-nums">
                  Prix fixe : {formatFcfa(order.priceFcfa)}
                  {order.tipFcfa > 0 ? ` + bonus ${formatFcfa(order.tipFcfa)}` : ''}
                </p>
              )}

              <div className="mt-5 w-full rounded-2xl border border-surface-border bg-surface p-4 text-left">
                <p className="text-xs font-bold uppercase tracking-wide text-ink-500">
                  Besoin d&apos;aller plus vite ?
                </p>
                <p className="mt-1 text-xs text-ink-700">
                  Ajoutez un pourboire pour prioriser la prise en charge auprès des livreurs proches.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {TIP_OPTIONS.map((amount) => (
                    <button
                      key={amount}
                      type="button"
                      disabled={tipMutation.isPending}
                      onClick={() => tipMutation.mutate(amount)}
                      className="rounded-pill border border-surface-border bg-surface-muted px-3 py-1.5 text-xs font-bold text-ink-950 tabular-nums transition-colors hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
                    >
                      +{formatFcfa(amount)}
                    </button>
                  ))}
                </div>
              </div>

              {feedback && (
                <p className="mt-4 w-full rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700">
                  {feedback}
                </p>
              )}
            </Card>
          </div>

          <div className="space-y-3 pt-6">
            <BigButton
              variant="secondary"
              loading={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate()}
            >
              Annuler gratuitement (&lt; 2 min)
            </BigButton>
          </div>
        </section>

        <section className="order-1 lg:order-2">
          <MapView
            mode="route"
            showDriver={false}
            pickupPoint={order?.pickup.point}
            dropoffPoint={order?.dropoff.point}
            pickupLabel={pickupLabel}
            dropoffLabel={dropoffLabel}
            routeBadge={`Recherche de livreur autour de ${pickupLabel}`}
            heightClassName="h-[300px] rounded-none border-0 lg:h-[calc(100vh-64px)]"
          />
        </section>
      </div>
    </ClientWebShell>
  );
}

export default function ClientSearchPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/historique">
      <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
        <SearchOrderContent />
      </Suspense>
    </ClientAuthGate>
  );
}
