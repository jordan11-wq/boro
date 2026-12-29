'use client';

import {
  DEFAULT_PRICING,
  PRIORITY_FEE_OPTIONS,
  VEHICLE_META,
  computeQuote,
  formatFcfa,
} from '@boro/core';
import type { Payer, PaymentMethod } from '@boro/core/data';
import { BigButton, Card, PriceTag } from '@boro/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Banknote,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ClientAuthGate, useClientSession } from '@/components/ClientAuthGate';
import { ClientWebShell } from '@/components/ClientChrome';
import { useClientData } from '@/providers/ClientProviders';
import { useToast } from '@/providers/ToastProvider';
import { useOrderDraftStore } from '@/stores/useOrderDraftStore';

const PAYMENT_CHOICES: ReadonlyArray<{
  value: PaymentMethod;
  label: string;
  tag: string;
  icon: typeof Banknote;
}> = [
  { value: 'especes', label: 'Espèces au livreur', tag: 'Paiement à la remise', icon: Banknote },
  { value: 'wave', label: 'Wave Côte d’Ivoire', tag: 'Mobile Money', icon: Smartphone },
  { value: 'orange_money', label: 'Orange Money', tag: 'Mobile Money', icon: Smartphone },
  { value: 'mtn_momo', label: 'MTN MoMo', tag: 'Mobile Money', icon: Smartphone },
  { value: 'moov_money', label: 'Moov Money', tag: 'Mobile Money', icon: Smartphone },
  { value: 'portefeuille', label: 'Portefeuille FastLivrô', tag: 'Solde prépayé', icon: Wallet },
];

export default function ClientSummaryPage() {
  const router = useRouter();
  const data = useClientData();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { data: session } = useClientSession();
  const clientId = session?.user.id ?? '';

  const {
    pickup,
    extraStops,
    dropoff,
    distanceMeters,
    durationSeconds,
    vehicleType,
    scheduleMode,
    scheduledSlot,
    category,
    handlingHelpers,
    roundTrip,
    thermalBag,
    codAmountFcfa,
    declaredValueFcfa,
    insuranceSelected,
    driverBoostFcfa,
    note,
    paymentMethod,
    payer,
    updateStop,
    setDriverBoostFcfa,
    setPaymentMethod,
    setPayer,
  } = useOrderDraftStore();

  const [error, setError] = useState<string | null>(null);
  const [breakdownOpen, setBreakdownOpen] = useState(true);

  const pricingRule = DEFAULT_PRICING[vehicleType];
  const effectiveHandlingHelpers = VEHICLE_META[vehicleType].isHeavy ? handlingHelpers : 0;
  const nowRef = useState(() => new Date())[0];

  const fallbackQuote = computeQuote(
    vehicleType,
    distanceMeters,
    {
      extraStops: extraStops.length,
      loadingHelp: effectiveHandlingHelpers > 0,
      handlingHelpers: effectiveHandlingHelpers,
      roundTrip,
      codAmountFcfa,
      declaredValueFcfa,
      insuranceSelected,
      pickupCommune: pickup.commune,
      dropoffCommune: dropoff.commune,
      priorityFeeFcfa: driverBoostFcfa,
    },
    nowRef,
  );

  const { data: serverQuote } = useQuery({
    queryKey: [
      'summary-quote',
      vehicleType,
      distanceMeters,
      extraStops.length,
      effectiveHandlingHelpers,
      roundTrip,
      codAmountFcfa,
      declaredValueFcfa,
      insuranceSelected,
      pickup.commune,
      dropoff.commune,
      driverBoostFcfa,
    ],
    queryFn: () =>
      data.orders.computeQuote({
        vehicleCode: vehicleType,
        distanceMeters,
        options: {
          extraStops: extraStops.length,
          handlingHelpers: effectiveHandlingHelpers,
          loadingHelp: effectiveHandlingHelpers > 0,
          roundTrip,
          priorityFeeFcfa: driverBoostFcfa,
          codAmountFcfa,
          declaredValueFcfa,
          insuranceSelected,
          pickupCommune: pickup.commune,
          dropoffCommune: dropoff.commune,
        },
        at: nowRef,
      }),
    staleTime: 15_000,
  });

  const quote = serverQuote ?? fallbackQuote;

  const extraNoteParts: string[] = [];
  if (scheduleMode === 'later') extraNoteParts.push(`Programmé : ${scheduledSlot}`);
  if (extraStops.length > 0) {
    extraNoteParts.push(
      `Arrêts intermédiaires : ${extraStops.map((s) => `${s.commune} (${s.landmarkText})`).join(' · ')}`,
    );
  }
  if (thermalBag) extraNoteParts.push('Sac isotherme demandé');
  if (note.trim()) extraNoteParts.push(note.trim());
  const fullNote = extraNoteParts.join(' | ') || undefined;

  const resolvedPickup = {
    ...pickup,
    contactName: pickup.contactName.trim() || session?.user.fullName?.trim() || 'Expéditeur',
    contactPhone: pickup.contactPhone.trim() || session?.user.phone?.trim() || '',
  };

  const createOrderMutation = useMutation({
    mutationFn: () => {
      if (!pickup.landmarkText.trim() || !dropoff.landmarkText.trim()) {
        throw new Error(
          'Veuillez renseigner le lieu de ramassage et le lieu de livraison avant de confirmer.',
        );
      }
      if (!dropoff.contactName.trim() || !dropoff.contactPhone.trim()) {
        throw new Error(
          'Renseignez le nom et le numéro +225 du destinataire pour recevoir le code SMS de remise.',
        );
      }
      return data.orders.createOrder({
        clientId,
        vehicleType,
        distanceMeters,
        durationSeconds,
        pickup: resolvedPickup,
        dropoff: {
          ...dropoff,
          contactName: dropoff.contactName.trim(),
          contactPhone: dropoff.contactPhone.trim(),
        },
        category,
        note: fullNote,
        paymentMethod,
        payer,
        options: {
          extraStops: extraStops.length,
          loadingHelp: effectiveHandlingHelpers > 0,
          handlingHelpers: effectiveHandlingHelpers,
          roundTrip,
          codAmountFcfa,
          declaredValueFcfa,
          insuranceSelected,
          pickupCommune: pickup.commune,
          dropoffCommune: dropoff.commune,
          driverBoostFcfa,
          priorityFeeFcfa: driverBoostFcfa,
        },
      });
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['client-orders'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success(
        `Commande #${created.publicRef} créée`,
        'Recherche d’un livreur proche en cours…',
      );
      router.push(`/recherche?id=${created.publicRef}`);
    },
    onError: (err) => {
      const msg = err instanceof Error ? err.message : 'Impossible de créer la commande.';
      setError(msg);
      toast.error('Création refusée', msg);
    },
  });

  return (
    <ClientAuthGate requireAuth redirectTo="/inscription?next=/recapitulatif">
      <ClientWebShell
        active="accueil"
        pageTitle="Récapitulatif de la commande"
        pageSubtitle="Vérifiez votre itinéraire, le tarif fixe garanti et votre moyen de paiement."
        backHref="/accueil"
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_420px]">
          <div className="space-y-5">
            <Card padding="lg" className="space-y-4">
              <h2 className="text-base font-extrabold text-ink-950">Mode de paiement</h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {PAYMENT_CHOICES.map((item) => {
                  const Icon = item.icon;
                  const selected = paymentMethod === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setPaymentMethod(item.value)}
                      className={
                        selected
                          ? 'flex items-center justify-between rounded-2xl border-2 border-ink-950 bg-ink-950 px-4 py-3.5 text-left text-sm font-bold text-white'
                          : 'flex items-center justify-between rounded-2xl border border-surface-border bg-surface-muted px-4 py-3.5 text-left text-sm font-medium text-ink-700 hover:bg-ink-100'
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon
                          className={selected ? 'h-4 w-4 text-brand-400' : 'h-4 w-4 text-ink-500'}
                        />
                        <span>{item.label}</span>
                      </span>
                      <span className={selected ? 'text-[11px] text-brand-300' : 'text-[11px] text-ink-500'}>
                        {item.tag}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="pt-2">
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-500">
                  Qui paie la livraison ?
                </p>
                <div className="grid max-w-sm grid-cols-2 gap-3">
                  {(['expediteur', 'destinataire'] as readonly Payer[]).map((choice) => {
                    const selected = payer === choice;
                    return (
                      <button
                        key={choice}
                        type="button"
                        onClick={() => setPayer(choice)}
                        className={
                          selected
                            ? 'rounded-pill bg-ink-950 py-2.5 text-center text-sm font-semibold text-white'
                            : 'rounded-pill border border-surface-border bg-surface-muted py-2.5 text-center text-sm font-semibold text-ink-700 hover:bg-ink-100'
                        }
                      >
                        {choice === 'expediteur' ? 'Expéditeur' : 'Destinataire'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </Card>

            <Card padding="lg" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-ink-950">Itinéraire &amp; contacts</h2>
                <span className="inline-flex items-center gap-1.5 rounded-pill bg-[#FAF8F5] px-3 py-1 text-xs font-bold text-ink-700">
                  <CalendarClock className="h-3.5 w-3.5 text-brand-500" />
                  <span>{scheduleMode === 'later' ? scheduledSlot : 'Ramassage immédiat'}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl bg-surface-muted p-3.5">
                  <p className="text-xs font-bold uppercase text-brand-600">
                    Départ · {pickup.commune}
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink-950">{pickup.landmarkText}</p>
                  <p className="mt-1 text-xs text-ink-500">
                    {resolvedPickup.contactName}
                    {resolvedPickup.contactPhone ? ` · ${resolvedPickup.contactPhone}` : ''}
                  </p>
                </div>

                {extraStops.map((stop, idx) => (
                  <div key={`${stop.commune}-${idx}`} className="rounded-2xl bg-brand-50/40 p-3.5">
                    <p className="text-xs font-bold uppercase text-brand-700">
                      Arrêt #{idx + 1} · {stop.commune}
                    </p>
                    <p className="mt-1 text-sm font-bold text-ink-950">{stop.landmarkText}</p>
                    {stop.contactName && (
                      <p className="mt-1 text-xs text-ink-500">{stop.contactName}</p>
                    )}
                  </div>
                ))}

                <div className="space-y-2 rounded-2xl bg-surface-muted p-3.5">
                  <p className="text-xs font-bold uppercase text-ink-700">
                    Arrivée · {dropoff.commune}
                  </p>
                  <p className="text-sm font-bold text-ink-950">{dropoff.landmarkText}</p>
                  <div className="grid grid-cols-1 gap-2 pt-1">
                    <input
                      type="text"
                      aria-label="Nom du destinataire"
                      placeholder="Nom du destinataire"
                      value={dropoff.contactName}
                      onChange={(e) => {
                        setError(null);
                        updateStop('dropoff', { contactName: e.target.value });
                      }}
                      className="w-full rounded-xl border border-[#DCD7CF] bg-white px-3 py-2 text-xs font-semibold text-ink-950 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
                    />
                    <input
                      type="tel"
                      aria-label="Téléphone du destinataire"
                      placeholder="Numéro +225 du destinataire (ex. 07 01 02 03 04)"
                      value={dropoff.contactPhone}
                      onChange={(e) => {
                        setError(null);
                        updateStop('dropoff', { contactPhone: e.target.value });
                      }}
                      className="w-full rounded-xl border border-[#DCD7CF] bg-white px-3 py-2 text-xs font-semibold text-ink-950 placeholder:text-ink-400 focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <p className="text-xs text-ink-500">
                Catégorie : <strong className="text-ink-950">{category}</strong>
                {thermalBag ? ' · Sac isotherme' : ''}
                {note ? ` · Note : ${note}` : ''}
              </p>
            </Card>

            <div className="flex gap-3 rounded-2xl bg-status-warning-bg p-4 text-sm text-status-warning-fg">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <p className="font-medium leading-relaxed">
                <strong>Objets interdits :</strong> espèces non déclarées, produits illicites,
                matières inflammables ou armes. Prix fixe garanti sans négociation.
              </p>
            </div>
          </div>

          <Card variant="elevated" padding="lg" className="h-fit space-y-4">
            <button
              type="button"
              onClick={() => setBreakdownOpen((v) => !v)}
              aria-expanded={breakdownOpen}
              className="flex w-full items-center justify-between text-left"
            >
              <div>
                <h2 className="text-base font-extrabold text-ink-950">Détail du prix garanti</h2>
                <p className="text-[11px] font-medium text-ink-500">
                  Calculé côté serveur · figé à la validation
                </p>
              </div>
              {breakdownOpen ? (
                <ChevronUp className="h-4 w-4 text-ink-500" />
              ) : (
                <ChevronDown className="h-4 w-4 text-ink-500" />
              )}
            </button>

            <div className="space-y-2.5 text-sm">
              {breakdownOpen && (
                <>
                  <div className="flex justify-between">
                    <span className="text-ink-500">Trajet</span>
                    <span className="font-bold">
                      {pickup.commune} → {dropoff.commune} ({quote.billedKm} km)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-500">
                      Course {VEHICLE_META[vehicleType].label} ({pricingRule.includedKm} km inclus)
                    </span>
                    <span className="font-mono font-semibold tabular-nums">
                      {formatFcfa(quote.coursePriceFcfa)}
                    </span>
                  </div>
                  {quote.longDistanceKm > 0 && (
                    <p className="text-xs font-medium text-emerald-700">
                      Réduction longue distance (-20 % au-delà de 20 km) incluse sur{' '}
                      {quote.longDistanceKm} km
                    </p>
                  )}
                  {quote.extraStopsFcfa > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ink-500">
                        Arrêts supplémentaires ({extraStops.length})
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        +{formatFcfa(quote.extraStopsFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.handlingFcfa > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ink-500">
                        Manutention ({effectiveHandlingHelpers} aide
                        {effectiveHandlingHelpers > 1 ? 's' : ''})
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        +{formatFcfa(quote.handlingFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.roundTripFcfa > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ink-500">Aller-retour</span>
                      <span className="font-mono font-semibold tabular-nums">
                        +{formatFcfa(quote.roundTripFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.isNight && (
                    <div className="flex justify-between text-brand-600">
                      <span>Majoration nuit (22 h – 6 h · +20 %)</span>
                      <span className="font-mono font-bold tabular-nums">
                        +{formatFcfa(quote.nightSurchargeFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.priorityFeeFcfa > 0 && (
                    <div className="flex justify-between text-status-success-fg">
                      <span>Frais de priorité (100 % livreur)</span>
                      <span className="font-mono font-bold tabular-nums">
                        +{formatFcfa(quote.priorityFeeFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.rainBonusFcfa > 0 && (
                    <div className="flex justify-between text-blue-700">
                      <span>Bonus pluie zone active (100 % livreur)</span>
                      <span className="font-mono font-bold tabular-nums">
                        +{formatFcfa(quote.rainBonusFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.insuranceFeeFcfa > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ink-500">
                        Assurance colis ({formatFcfa(declaredValueFcfa)})
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        +{formatFcfa(quote.insuranceFeeFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.codFeeFcfa > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ink-500">
                        Frais d&apos;encaissement ({formatFcfa(codAmountFcfa)})
                      </span>
                      <span className="font-mono font-semibold tabular-nums">
                        +{formatFcfa(quote.codFeeFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.clientServiceFeeFcfa > 0 && (
                    <div className="flex justify-between">
                      <span className="text-ink-500">Frais de service</span>
                      <span className="font-mono font-semibold tabular-nums">
                        +{formatFcfa(quote.clientServiceFeeFcfa)}
                      </span>
                    </div>
                  )}
                  {quote.roundingAdjustmentFcfa > 0 && (
                    <div className="flex justify-between text-ink-500">
                      <span>Arrondi tarifaire (multiple de 50 F sup.)</span>
                      <span className="font-mono font-semibold tabular-nums">
                        +{formatFcfa(quote.roundingAdjustmentFcfa)}
                      </span>
                    </div>
                  )}
                </>
              )}

              <div className="rounded-2xl bg-surface-muted p-3">
                <p className="text-xs font-bold text-ink-700">
                  Frais de priorité (optionnel · 100 % livreur)
                </p>
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {PRIORITY_FEE_OPTIONS.map((boost) => {
                    const active = driverBoostFcfa === boost;
                    return (
                      <button
                        key={boost}
                        type="button"
                        onClick={() => setDriverBoostFcfa(boost)}
                        className={
                          active
                            ? 'rounded-xl bg-ink-950 py-1.5 font-mono text-xs font-bold text-white'
                            : 'rounded-xl border border-surface-border bg-white py-1.5 font-mono text-xs font-semibold text-ink-700 hover:border-brand-300'
                        }
                      >
                        {boost === 0 ? 'Standard' : `+${boost} F`}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between border-t border-surface-border pt-3 text-base">
                <span className="font-extrabold text-ink-950">Total à payer</span>
                <PriceTag amountFcfa={quote.totalFcfa} size="lg" accent />
              </div>

              <p className="text-[11px] leading-relaxed text-ink-500">
                Annulation gratuite avant acceptation par un livreur, puis{' '}
                {VEHICLE_META[vehicleType].isHeavy ? '1 000 FCFA' : '300 FCFA'} après acceptation.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-xl bg-status-danger-bg px-3 py-2 text-xs font-semibold text-status-danger-fg"
              >
                {error}
              </p>
            )}

            <div className="pt-2">
              <BigButton
                variant="primary"
                loading={createOrderMutation.isPending}
                onClick={() => createOrderMutation.mutate()}
              >
                Confirmer et trouver un livreur · {formatFcfa(quote.totalFcfa)}
              </BigButton>
            </div>
          </Card>
        </div>
      </ClientWebShell>
    </ClientAuthGate>
  );
}
