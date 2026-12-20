'use client';

import { formatFcfa } from '@boro/core';
import { BigButton, Card, OtpInput, PhotoCapture, PriceTag, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Banknote, KeyRound } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

function DeliveryProofContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? 'BR-240801';
  const data = useDriverData();
  const queryClient = useQueryClient();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);

  const [code, setCode] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [codConfirmed, setCodConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      data.orders.verifyDelivery(orderId, {
        code,
        hasPhoto,
        codConfirmed: (order?.codAmountFcfa ?? 0) === 0 || codConfirmed,
      }),
    onSuccess: (updated) => {
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['driver', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['wallet', activeDriverId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-orders', activeDriverId] });
      router.push(`/course/fin?id=${updated.publicRef}`);
    },
    onError: (err) => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      setError(err instanceof Error ? err.message : 'Vérification impossible.');
    },
  });

  const absentMutation = useMutation({
    mutationFn: () =>
      data.orders.transitionOrder(orderId, 'echec', 'livreur', {
        hasPhoto,
        note: 'Destinataire absent après appel et attente sur place',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-orders', activeDriverId] });
      router.push('/historique');
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Impossible de déclarer un échec.');
    },
  });

  if (isLoading || !order) {
    return (
      <DriverWebShell active="course" pageTitle={`Preuve de livraison · #${orderId}`}>
        <Card padding="lg">
          <p className="text-sm text-ink-500">
            {isLoading ? 'Chargement de la livraison…' : 'Course introuvable.'}
          </p>
        </Card>
      </DriverWebShell>
    );
  }

  return (
    <DriverWebShell
      active="course"
      pageTitle={`Preuve de livraison · #${order.publicRef}`}
      pageSubtitle="Code à 4 chiffres du destinataire, photo de remise et confirmation d'encaissement."
      rightAction={<StatusBadge status={order.status} />}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card padding="lg" className="space-y-5">
          <p className="text-sm text-ink-500">
            Demandez le <strong className="text-ink-950">code à 4 chiffres</strong> reçu par SMS par
            le destinataire (<strong className="text-ink-950">{order.dropoff.contactName}</strong>).
          </p>

          <div className="flex items-center justify-between rounded-2xl bg-brand-50 px-3.5 py-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-brand-700">
              <KeyRound className="h-3.5 w-3.5" />
              Code SMS démo (pour tester)
            </span>
            <button
              type="button"
              onClick={() => setCode(order.deliveryCode)}
              className="rounded-lg bg-white px-2.5 py-1 font-extrabold tracking-widest text-ink-950 shadow-card tabular-nums hover:bg-brand-100"
            >
              {order.deliveryCode} · Remplir
            </button>
          </div>

          <OtpInput
            length={4}
            value={code}
            onChange={(val) => {
              setCode(val);
              setError(null);
            }}
            label={`Code de livraison (${order.deliveryCodeAttempts}/5 essais utilisés)`}
          />

          <PhotoCapture
            label="Photo de remise du colis"
            hint="Colis remis au destinataire ou devant le portail"
            required
            captured={hasPhoto}
            onCapture={() => {
              setHasPhoto((v) => !v);
              setError(null);
            }}
          />
        </Card>

        <div className="space-y-4">
          {order.codAmountFcfa > 0 && (
            <Card variant="elevated" padding="lg" className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-bold text-ink-950">
                  <Banknote className="h-4 w-4 text-brand-500" />
                  Montant à encaisser
                </span>
                <PriceTag amountFcfa={order.codAmountFcfa} size="lg" accent />
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-surface-muted px-4 py-3.5 text-sm font-semibold text-ink-950">
                <input
                  type="checkbox"
                  checked={codConfirmed}
                  onChange={(e) => setCodConfirmed(e.target.checked)}
                  className="h-5 w-5 accent-brand-500"
                />
                <span>
                  Je confirme avoir encaissé {formatFcfa(order.codAmountFcfa)} en espèces
                </span>
              </label>
            </Card>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-status-danger-bg px-4 py-3 text-xs font-bold text-status-danger-fg"
            >
              {error}
            </p>
          )}

          <BigButton
            variant="primary"
            loading={verifyMutation.isPending}
            onClick={() => verifyMutation.mutate()}
          >
            Valider la livraison
          </BigButton>

          <BigButton
            variant="outline"
            loading={absentMutation.isPending}
            onClick={() => absentMutation.mutate()}
            leftIcon={<AlertTriangle className="h-4 w-4 text-status-danger-fg" />}
          >
            Destinataire absent (déclarer un échec)
          </BigButton>
        </div>
      </div>
    </DriverWebShell>
  );
}

export default function DriverDeliveryPage() {
  return (
    <Suspense fallback={<div className="p-6 text-center text-sm text-ink-500">Chargement…</div>}>
      <DeliveryProofContent />
    </Suspense>
  );
}
