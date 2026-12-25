'use client';

import { DEFAULT_VEHICLE_TYPES, formatFcfa } from '@boro/core';
import type { BoroSupabaseDataClient } from '@boro/core/data';
import { BigButton, Card, OtpInput, PhotoCapture, PriceTag, StatusBadge } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Banknote, PhoneCall, RotateCcw, ShieldAlert } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';

import { DriverWebShell } from '@/components/DriverChrome';
import { useDriverData } from '@/providers/DriverProviders';
import { useDriverStore } from '@/stores/useDriverStore';

function DeliveryProofContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get('id') ?? '';
  const data = useDriverData();
  const queryClient = useQueryClient();
  const activeDriverId = useDriverStore((s) => s.activeDriverId);

  const [code, setCode] = useState('');
  const [hasPhoto, setHasPhoto] = useState(false);
  const [codConfirmed, setCodConfirmed] = useState(false);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [attemptLogs, setAttemptLogs] = useState<string[]>([]);
  const [returnNotice, setReturnNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', orderId],
    queryFn: () => data.orders.getOrder(orderId),
    enabled: Boolean(orderId),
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

  const attemptMutation = useMutation({
    mutationFn: async () => {
      const sb = (data as Partial<BoroSupabaseDataClient>)?.supabase as
        | {
            rpc: (
              fn: string,
              args: Record<string, unknown>,
            ) => Promise<{ data: Record<string, unknown> | null; error: { message: string } | null }>;
          }
        | undefined;
      if (sb && order) {
        const { data: res, error: rpcErr } = await sb.rpc('record_delivery_attempt', {
          p_order_id: order.id,
          p_note: 'Appel destinataire sans réponse',
        });
        if (rpcErr) throw new Error(rpcErr.message);
        return Number(res?.deliveryAttemptsCount ?? attemptsCount + 1);
      }
      return attemptsCount + 1;
    },
    onSuccess: (nextCount) => {
      setError(null);
      setAttemptsCount(nextCount);
      setAttemptLogs((prev) => [
        ...prev,
        `Tentative #${nextCount} tracée à ${new Date().toLocaleTimeString('fr-CI', {
          hour: '2-digit',
          minute: '2-digit',
        })}`,
      ]);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Impossible de tracer la tentative.');
    },
  });

  const returnMutation = useMutation({
    mutationFn: async () => {
      if (attemptsCount < 2) {
        throw new Error(
          'Enregistrez d’abord 2 tentatives d’appel tracées avant de déclencher le retour.',
        );
      }
      const sb = (data as Partial<BoroSupabaseDataClient>)?.supabase as
        | {
            rpc: (
              fn: string,
              args: Record<string, unknown>,
            ) => Promise<{ error: { message: string } | null }>;
          }
        | undefined;
      if (sb && order) {
        const { error: rpcErr } = await sb.rpc('trigger_order_return', {
          p_order_id: order.id,
          p_note: 'Destinataire injoignable après 2 tentatives — retour expéditeur',
        });
        if (rpcErr) throw new Error(rpcErr.message);
      }
      return data.orders.transitionOrder(orderId, 'echec', 'livreur', {
        hasPhoto,
        note: 'Retour expéditeur déclenché après 2 tentatives tracées',
      });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['order', orderId] });
      void queryClient.invalidateQueries({ queryKey: ['driver-orders', activeDriverId] });
      setReturnNotice('Retour expéditeur enregistré avec frais de retour appliqués.');
      setTimeout(() => router.push('/historique'), 700);
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : 'Impossible de déclencher le retour.');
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
          {order.priceBreakdown?.mustReturnSameDay && (
            <Card
              padding="md"
              className="flex items-start gap-3 border-amber-300 bg-amber-50 text-amber-950"
            >
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div className="text-xs font-semibold leading-relaxed">
                <p className="text-sm font-extrabold">
                  Colis de valeur ({formatFcfa(order.priceBreakdown.declaredValueFcfa)})
                </p>
                <p>
                  Interdiction de garder ce colis la nuit : s’il n’est pas livré avant{' '}
                  <strong>{order.priceBreakdown.valueReturnCutoffHour} h</strong>, le retour à
                  l’expéditeur est obligatoire le jour même.
                </p>
              </div>
            </Card>
          )}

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

          {returnNotice && (
            <p className="rounded-2xl bg-status-success-bg px-4 py-3 text-xs font-bold text-status-success-fg">
              {returnNotice}
            </p>
          )}

          <BigButton
            variant="primary"
            loading={verifyMutation.isPending}
            onClick={() => verifyMutation.mutate()}
          >
            Valider la livraison
          </BigButton>

          <Card padding="md" className="space-y-3 border-surface-border bg-surface-subtle">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold uppercase tracking-wide text-ink-700">
                Destinataire injoignable (2 tentatives obligatoires)
              </p>
              <span className="font-mono text-xs font-bold text-brand-600">
                {Math.min(2, attemptsCount)}/2 tentatives
              </span>
            </div>

            {attemptLogs.length > 0 && (
              <ul className="space-y-1 text-xs font-medium text-ink-600">
                {attemptLogs.map((log) => (
                  <li key={log}>• {log}</li>
                ))}
              </ul>
            )}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <BigButton
                variant="secondary"
                loading={attemptMutation.isPending}
                onClick={() => attemptMutation.mutate()}
                leftIcon={<PhoneCall className="h-4 w-4 text-brand-600" />}
              >
                Tracer une tentative ({attemptsCount}/2)
              </BigButton>
              <BigButton
                variant="outline"
                disabled={attemptsCount < 2}
                loading={returnMutation.isPending}
                onClick={() => returnMutation.mutate()}
                leftIcon={<RotateCcw className="h-4 w-4 text-status-danger-fg" />}
              >
                Retour (+
                {formatFcfa(DEFAULT_VEHICLE_TYPES[order.vehicleType]?.returnFeeFcfa ?? 500)})
              </BigButton>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] text-ink-500">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span>
                Frais de retour payés par l’expéditeur après 2 tentatives d’appel tracées.
              </span>
            </p>
          </Card>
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
