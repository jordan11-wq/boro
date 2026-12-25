'use client';

import { DEFAULT_PRICING, formatFcfa } from '@boro/core';
import { BigButton, Card, PriceTag, StarRating, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { ClientAuthGate } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';

const TIP_AMOUNTS = [0, 200, 500, 1000] as const;

function OrderFinishContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? '';
  const data = useClientData();
  const queryClient = useQueryClient();

  const [stars, setStars] = useState(5);
  const [selectedTip, setSelectedTip] = useState<number>(500);
  const [saved, setSaved] = useState(false);

  const { data: order } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
    enabled: Boolean(orderId),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      await data.orders.rateOrder(orderId, stars);
      if (selectedTip > 0) {
        await data.orders.addTip(orderId, selectedTip);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['client-orders'] });
      setSaved(true);
      setTimeout(() => router.push('/historique'), 600);
    },
  });

  return (
    <ClientWebShell
      active="historique"
      pageTitle={`Course #${order?.publicRef ?? orderId} terminée`}
      pageSubtitle="Reçu de livraison, note du livreur et pourboire optionnel."
      backHref="/historique"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card variant="elevated" padding="lg" className="flex flex-col items-center justify-center text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-status-success-bg text-status-success-fg">
            <CheckCircle2 className="h-9 w-9" />
          </span>
          <div className="mt-3">
            <StatusBadge status={order?.status ?? 'livre'} />
          </div>
          <h2 className="mt-3 text-2xl font-extrabold text-ink-950">Colis bien remis !</h2>
          <p className="mt-1 text-sm text-ink-500">
            Reçu #{order?.publicRef ?? orderId} · Code à 4 chiffres vérifié et photo de remise enregistrée
          </p>
          <div className="mt-5">
            <PriceTag amountFcfa={order?.priceFcfa ?? DEFAULT_PRICING.moto.baseFcfa} size="xl" />
          </div>
        </Card>

        <Card padding="lg" className="space-y-5">
          <div className="space-y-2 text-center">
            <p className="text-base font-extrabold text-ink-950">
              Notez {order?.driverName ?? 'votre livreur'}
            </p>
            <div className="flex justify-center">
              <StarRating value={stars} onChange={setStars} />
            </div>
          </div>

          <div className="space-y-3 border-t border-surface-border pt-4">
            <p className="text-sm font-bold text-ink-950">
              Ajouter un pourboire (100 % livreur · 0 % commission)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {TIP_AMOUNTS.map((tip) => {
                const active = tip === selectedTip;
                return (
                  <button
                    key={tip}
                    type="button"
                    onClick={() => setSelectedTip(tip)}
                    className={
                      active
                        ? 'rounded-pill bg-ink-950 py-2.5 text-sm font-bold text-white tabular-nums'
                        : 'rounded-pill border border-surface-border bg-surface-muted py-2.5 text-sm font-semibold text-ink-700 tabular-nums hover:bg-ink-100'
                    }
                  >
                    {tip === 0 ? 'Aucun' : `+${formatFcfa(tip)}`}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-surface-border bg-surface-muted px-3 py-2">
              <label htmlFor="custom-tip-input" className="text-xs font-bold text-ink-600 whitespace-nowrap">
                Montant libre :
              </label>
              <input
                id="custom-tip-input"
                type="number"
                min={0}
                step={100}
                value={selectedTip}
                onChange={(e) => setSelectedTip(Math.max(0, Math.round(Number(e.target.value || 0))))}
                className="w-full rounded-lg border border-surface-border bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-ink-950 focus:border-brand-500 focus:outline-none"
              />
              <span className="font-mono text-xs font-bold text-ink-500">FCFA</span>
            </div>
          </div>

          {saved && (
            <p className="rounded-xl bg-status-success-bg px-3.5 py-2.5 text-center text-xs font-bold text-status-success-fg">
              Merci ! Votre note ({stars}/5) a bien été enregistrée.
            </p>
          )}

          <div className="pt-2">
            <BigButton
              variant="primary"
              loading={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
            >
              Valider ma note
            </BigButton>
          </div>

          <Link
            href={`/signaler?id=${order?.publicRef ?? orderId}`}
            className="flex items-center justify-center gap-2 py-1 text-sm font-semibold text-status-danger-fg hover:underline"
          >
            <AlertCircle className="h-4 w-4" />
            <span>Signaler un problème sur cette course</span>
          </Link>
        </Card>
      </div>
    </ClientWebShell>
  );
}

export default function ClientOrderFinishPage() {
  return (
    <ClientAuthGate requireAuth redirectTo="/connexion?next=/historique">
      <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
        <OrderFinishContent />
      </Suspense>
    </ClientAuthGate>
  );
}
