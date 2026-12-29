'use client';

import {
  DEFAULT_PRICING,
  DEFAULT_PRICING_CATALOG,
  PRIORITY_FEE_OPTIONS,
  VEHICLE_META,
  VEHICLE_TYPES,
  computeCodFeeFcfa,
  computeInsuranceFeeFcfa,
  computeQuote,
  formatFcfa,
  isTerminalOrderStatus,
  reverseGeocodeAbidjan,
  type AbidjanPlaceSuggestion,
  type PricingCatalogConfig,
  type RainModeZoneConfig,
  type VehiclePricingConfig,
  type VehicleType,
} from '@boro/core';
import type { BoroSupabaseDataClient } from '@boro/core/data';
import {
  BigButton,
  MapView,
  PlaceSearchInput,
  PriceTag,
  StatusBadge,
  VehicleIllustration,
} from '@boro/ui';
import { useQuery } from '@tanstack/react-query';
import {
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Crosshair,
  Info,
  MapPin,
  Package,
  Plus,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useClientSession } from '@/components/ClientAuthGate';
import { SpringToggle } from '@/components/MotionPrimitives';
import { getCurrentClientPosition } from '@/native/capacitorClientBridge';
import { useClientData } from '@/providers/ClientProviders';
import { useToast } from '@/providers/ToastProvider';
import {
  MAX_EXTRA_STOPS,
  MAX_TOTAL_STOPS,
  SCHEDULE_SLOTS,
  useOrderDraftStore,
} from '@/stores/useOrderDraftStore';

const FEATURED_VEHICLES: readonly VehicleType[] = VEHICLE_TYPES;

/**
 * Espace de commande client FastLivrô inspiré directement de Lalamove :
 * - Panneau gauche : Itinéraire multi-arrêts (max. 5), Type de véhicule + panneau Détails & dimensions,
 *   Heure de ramassage (Maintenant / Plus tard), Services supplémentaires, Pied fixe avec prix immédiat
 * - Panneau droit : Grande carte interactive d'Abidjan avec badge de zone « Abidjan »
 */
export function BookingWorkspace() {
  const router = useRouter();
  const data = useClientData();
  const toast = useToast();
  const { data: session } = useClientSession();
  const clientId = session?.user.id ?? '';
  const [showVehicleGuide, setShowVehicleGuide] = useState(false);
  const [showPriceDetail, setShowPriceDetail] = useState(false);
  const [locatingPickup, setLocatingPickup] = useState(false);

  const {
    pickupConfigured,
    dropoffConfigured,
    pickup,
    extraStops,
    dropoff,
    distanceMeters,
    etaLabel,
    vehicleType,
    scheduleMode,
    scheduledSlot,
    category,
    loadingHelp,
    handlingHelpers,
    roundTrip,
    thermalBag,
    codAmountFcfa,
    declaredValueFcfa,
    insuranceSelected,
    driverBoostFcfa,
    note,
    addExtraStop,
    removeExtraStop,
    updateExtraStop,
    setVehicleType,
    setScheduleMode,
    setScheduledSlot,
    toggleLoadingHelp,
    setHandlingHelpers,
    toggleRoundTrip,
    toggleThermalBag,
    setCodAmountFcfa,
    setDeclaredValueFcfa,
    toggleInsuranceSelected,
    setDriverBoostFcfa,
    updateStop,
    clearStop,
    setResolvedRouteMetrics,
  } = useOrderDraftStore();

  const hasCompleteRoute = pickupConfigured && dropoffConfigured;
  const configuredExtraPoints = extraStops
    .filter((s) => Boolean(s.landmarkText.trim()))
    .map((s) => s.point);

  useEffect(() => {
    if (!session?.user) return;
    if (pickup.contactName === 'Expéditeur' || pickup.contactPhone === '+2250700000000') {
      updateStop('pickup', {
        contactName: session.user.fullName,
        contactPhone: session.user.phone,
      });
    }
  }, [session?.user, pickup.contactName, pickup.contactPhone, updateStop]);

  const { data: orders, isLoading } = useQuery({
    queryKey: ['client-orders', clientId],
    queryFn: () => data.orders.listOrders({ clientId }),
    enabled: Boolean(clientId),
  });

  const activeOrders = (orders ?? []).filter((o) => !isTerminalOrderStatus(o.status));
  const latestActive = activeOrders[0];

  const { data: liveVehiclesCatalog } = useQuery<Partial<PricingCatalogConfig> | null>({
    queryKey: ['client-live-vehicle-tariffs'],
    queryFn: async () => {
      const sb = (data as Partial<BoroSupabaseDataClient>)?.supabase as
        | {
            from: (table: string) => {
              select: (cols: string) => Promise<{ data: Record<string, unknown>[] | null }>;
            };
          }
        | undefined;
      if (!sb) return null;
      const [{ data: rows }, { data: rainRows }] = await Promise.all([
        sb.from('vehicle_types').select('*'),
        sb.from('rain_mode_zones').select('*'),
      ]);
      if (!rows || rows.length === 0) return null;
      const vehicles: Record<string, VehiclePricingConfig> = {
        ...DEFAULT_PRICING_CATALOG.vehicles,
      };
      for (const r of rows) {
        const code = String(r.code);
        const base = vehicles[code] ?? DEFAULT_PRICING_CATALOG.vehicles.moto!;
        vehicles[code] = {
          ...base,
          code,
          name: String(r.name ?? base.name),
          description: String(r.description ?? base.description),
          basePriceFcfa: Number(r.base_price_fcfa ?? base.basePriceFcfa),
          includedKm: Number(r.included_km ?? base.includedKm),
          pricePerKmFcfa: Number(r.price_per_km_fcfa ?? base.pricePerKmFcfa),
          minPriceFcfa: Number(r.min_price_fcfa ?? base.minPriceFcfa),
          isHeavy: Boolean(r.is_heavy ?? base.isHeavy),
          maxWeightKg: Number(r.max_weight_kg ?? base.maxWeightKg),
          dailySubscriptionFcfa: Number(r.daily_subscription_fcfa ?? base.dailySubscriptionFcfa),
          returnFeeFcfa: Number(r.return_fee_fcfa ?? base.returnFeeFcfa),
          active: Boolean(r.active ?? true),
        };
      }
      const rainZones: RainModeZoneConfig[] = (rainRows ?? []).map((r) => ({
        commune: String(r.commune),
        active: Boolean(r.active),
        bonusFcfa: Number(r.bonus_fcfa ?? 200),
      }));
      return { vehicles, rainZones };
    },
    staleTime: 30_000,
  });

  const dayDate = new Date('2026-12-11T14:00:00Z');
  const isHeavyVehicle = VEHICLE_META[vehicleType].isHeavy;
  const effectiveHandlingHelpers = isHeavyVehicle ? handlingHelpers : 0;

  const fallbackQuote = computeQuote(
    vehicleType,
    distanceMeters,
    {
      extraStops: extraStops.length,
      roundTrip,
      loadingHelp: effectiveHandlingHelpers > 0,
      handlingHelpers: effectiveHandlingHelpers,
      codAmountFcfa,
      declaredValueFcfa,
      insuranceSelected,
      pickupCommune: pickupConfigured ? pickup.commune : undefined,
      dropoffCommune: dropoffConfigured ? dropoff.commune : undefined,
      priorityFeeFcfa: driverBoostFcfa,
    },
    dayDate,
    liveVehiclesCatalog ?? undefined,
  );

  const { data: serverQuote } = useQuery({
    queryKey: [
      'client-quote',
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
          pickupCommune: pickupConfigured ? pickup.commune : undefined,
          dropoffCommune: dropoffConfigured ? dropoff.commune : undefined,
        },
        at: dayDate,
      }),
    staleTime: 15_000,
  });

  const activeQuote = serverQuote ?? fallbackQuote;
  const dynamicCodFeeFcfa = computeCodFeeFcfa(codAmountFcfa > 0 ? codAmountFcfa : 15000);
  const dynamicInsurance = computeInsuranceFeeFcfa(
    declaredValueFcfa > 0 ? declaredValueFcfa : 50000,
    true,
  );

  const totalStopsCount = 2 + extraStops.length;
  const isCodEnabled = codAmountFcfa > 0;

  const handleUseMyGpsPickup = async () => {
    setLocatingPickup(true);
    try {
      const pos = await getCurrentClientPosition();
      const nextPoint = { lat: pos.lat, lng: pos.lng };
      const resolved = await reverseGeocodeAbidjan(nextPoint);
      updateStop('pickup', {
        commune: resolved.commune,
        landmarkText: resolved.landmark,
        point: nextPoint,
      });
      toast.success(
        'Position GPS détectée',
        `Départ mis à jour : ${resolved.commune} · ${resolved.landmark}`,
      );
    } catch (err) {
      toast.error(
        'GPS indisponible',
        err instanceof Error
          ? err.message
          : 'Autorisez la localisation dans votre navigateur ou posez l’épingle sur la carte.',
      );
    } finally {
      setLocatingPickup(false);
    }
  };

  const handleSelectPlace = (kind: 'pickup' | 'dropoff', place: AbidjanPlaceSuggestion) => {
    updateStop(kind, {
      commune: place.commune,
      landmarkText: place.label,
      point: place.point,
    });
  };

  const handleProceed = () => {
    if (!pickupConfigured || !dropoffConfigured) {
      toast.error(
        'Itinéraire incomplet',
        'Choisissez d’abord le lieu de ramassage et le lieu de livraison à Abidjan.',
      );
      return;
    }
    router.push('/recapitulatif');
  };

  return (
    <>
      <div className="grid min-h-[calc(100vh-64px)] grid-cols-1 lg:grid-cols-[490px_1fr] xl:grid-cols-[520px_1fr]">
        {/* Colonne gauche : Panneau de commande Lalamove */}
        <section className="order-2 flex flex-col justify-between border-r border-[#EAE6E0] bg-white lg:order-1 lg:h-[calc(100vh-64px)] lg:overflow-y-auto">
          <div className="space-y-6 p-5 sm:p-6">
            {/* En-tête simple + course en cours */}
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-ink-950 sm:text-2xl">
                  Envoyer un colis
                </h1>
                <p className="mt-0.5 text-xs font-medium text-ink-500">
                  Prix fixe affiché avant validation · Abidjan dès 1 000 FCFA
                </p>
              </div>
              {latestActive && (
                <Link
                  href={
                    latestActive.status === 'en_attente'
                      ? `/recherche?id=${latestActive.publicRef}`
                      : `/course?id=${latestActive.publicRef}`
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-pill border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-600 transition-colors hover:bg-brand-100"
                >
                  <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />
                  <span>Suivi #{latestActive.publicRef}</span>
                </Link>
              )}
            </div>

            {/* ============================================================== */}
            {/* BLOC 1 : ITINÉRAIRE (MAX. 5 ARRÊTS) — Style capture Lalamove   */}
            {/* ============================================================== */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">
                  Itinéraire (max. {MAX_TOTAL_STOPS} arrêts)
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={locatingPickup}
                    onClick={() => void handleUseMyGpsPickup()}
                    className="inline-flex items-center gap-1 rounded-pill bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 transition-colors hover:bg-brand-100 disabled:opacity-60"
                  >
                    <Crosshair className="h-3.5 w-3.5 text-brand-500" />
                    <span>{locatingPickup ? 'GPS…' : 'Ma position'}</span>
                  </button>
                  <Link
                    href="/adresses"
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>Adresses favorites</span>
                  </Link>
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5E0D8] bg-white shadow-[0_2px_10px_rgba(14,14,16,0.03)]">
                {/* Départ : recherche directe en temps réel + lien carte/repère */}
                <div className="flex items-center gap-3 border-b border-[#F1EDE7] px-4 py-3">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 border-brand-500 bg-white" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-brand-600">
                      Lieu de ramassage
                    </p>
                    <PlaceSearchInput
                      compact
                      ariaLabel="Lieu de ramassage à Abidjan"
                      value={
                        pickupConfigured
                          ? `${pickup.commune}${pickup.landmarkText ? ` · ${pickup.landmarkText}` : ''}`
                          : ''
                      }
                      placeholder="Ex. Cocody Angré, Marcory Zone 4, Plateau…"
                      onSelect={(place) => handleSelectPlace('pickup', place)}
                      onClear={() => clearStop('pickup')}
                    />
                  </div>
                  <Link
                    href="/adresse?pour=depart"
                    title="Choisir sur la carte et préciser le contact"
                    aria-label="Choisir le lieu de ramassage sur la carte"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] text-ink-600 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-600"
                  >
                    <MapPin className="h-4 w-4" />
                  </Link>
                </div>

                {/* Arrêts intermédiaires (multi-arrêts) */}
                {extraStops.map((stop, idx) => (
                  <div
                    key={`extra-${idx}`}
                    className="flex items-center gap-3 border-b border-[#F1EDE7] bg-[#FDFBF8] px-4 py-3"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 font-mono text-[10px] font-extrabold text-brand-700">
                      {idx + 2}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-ink-500">
                        Arrêt intermédiaire #{idx + 1} (+
                        {formatFcfa(DEFAULT_PRICING[vehicleType].extraStopFcfa)})
                      </p>
                      <PlaceSearchInput
                        compact
                        ariaLabel={`Arrêt intermédiaire ${idx + 1}`}
                        value={
                          stop.landmarkText
                            ? `${stop.commune}${stop.landmarkText ? ` · ${stop.landmarkText}` : ''}`
                            : ''
                        }
                        placeholder="Rechercher un arrêt à Abidjan…"
                        onSelect={(place) =>
                          updateExtraStop(idx, {
                            commune: place.commune,
                            landmarkText: place.label,
                            point: place.point,
                          })
                        }
                        onClear={() =>
                          updateExtraStop(idx, {
                            commune: '',
                            landmarkText: '',
                          })
                        }
                      />
                    </div>
                    <Link
                      href={`/adresse?pour=arret&index=${idx}`}
                      title="Poser l'arrêt sur la carte"
                      aria-label={`Poser l'arrêt ${idx + 1} sur la carte`}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-500 hover:bg-brand-50 hover:text-brand-600"
                    >
                      <MapPin className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      aria-label={`Supprimer l'arrêt ${idx + 1}`}
                      onClick={() => removeExtraStop(idx)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-ink-400 hover:bg-status-danger-bg hover:text-status-danger-fg"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}

                {/* Arrivée : recherche directe en temps réel + lien carte/repère */}
                <div className="flex items-center gap-3 border-b border-[#F1EDE7] px-4 py-3">
                  <MapPin className="h-4 w-4 shrink-0 text-brand-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-ink-500">
                      Lieu de livraison
                    </p>
                    <PlaceSearchInput
                      compact
                      ariaLabel="Lieu de livraison à Abidjan"
                      value={
                        dropoffConfigured
                          ? `${dropoff.commune}${dropoff.landmarkText ? ` · ${dropoff.landmarkText}` : ''}`
                          : ''
                      }
                      placeholder="Ex. Treichville, Koumassi, Riviera, Plateau…"
                      onSelect={(place) => handleSelectPlace('dropoff', place)}
                      onClear={() => clearStop('dropoff')}
                    />
                  </div>
                  <Link
                    href="/adresse?pour=arrivee"
                    title="Choisir sur la carte et préciser le destinataire"
                    aria-label="Choisir le lieu de livraison sur la carte"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] text-ink-600 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-600"
                  >
                    <MapPin className="h-4 w-4" />
                  </Link>
                </div>

                {/* Bouton + Ajouter un arrêt (style Lalamove) */}
                <div className="flex items-center justify-between px-4 py-2.5">
                  <button
                    type="button"
                    disabled={extraStops.length >= MAX_EXTRA_STOPS}
                    onClick={() => {
                      addExtraStop();
                      toast.info(
                        'Arrêt ajouté',
                        `+${formatFcfa(DEFAULT_PRICING[vehicleType].extraStopFcfa)} ajoutés au tarif fixe.`,
                      );
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-500 transition-colors hover:text-brand-600 disabled:cursor-not-allowed disabled:text-ink-400"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      {extraStops.length >= MAX_EXTRA_STOPS
                        ? `Maximum atteint (${MAX_TOTAL_STOPS} arrêts)`
                        : 'Ajouter un arrêt'}
                    </span>
                  </button>
                  <span className="font-mono text-[11px] font-semibold text-ink-400">
                    {totalStopsCount}/{MAX_TOTAL_STOPS} arrêts
                  </span>
                </div>
              </div>
            </div>

            {/* ============================================================== */}
            {/* BLOC 2 : TYPE DE VÉHICULE + Détails & dimensions (Capture 1&3) */}
            {/* ============================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">
                  Type de véhicule
                </h2>
                <button
                  type="button"
                  onClick={() => setShowVehicleGuide(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-500 hover:underline"
                >
                  <Info className="h-3.5 w-3.5" />
                  <span>Détails &amp; dimensions</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {FEATURED_VEHICLES.map((type) => {
                  const isSelected = vehicleType === type;
                  const meta = VEHICLE_META[type];
                  const preview = computeQuote(
                    type,
                    distanceMeters,
                    { extraStops: extraStops.length },
                    dayDate,
                    liveVehiclesCatalog ?? undefined,
                  );

                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setVehicleType(type)}
                      className={
                        isSelected
                          ? 'boro-card-lift flex flex-col items-center rounded-2xl border-2 border-brand-500 bg-brand-50/50 p-3 text-center shadow-warm'
                          : 'boro-card-lift flex flex-col items-center rounded-2xl border border-[#EAE6E0] bg-white p-3 text-center hover:border-ink-200 hover:bg-[#FAF8F5]'
                      }
                    >
                      <VehicleIllustration type={type} className="h-14 w-20" />
                      <span className="mt-2 text-xs font-extrabold text-ink-950">{meta.label}</span>
                      <span className="mt-0.5 font-mono text-xs font-bold text-brand-600 tabular-nums">
                        {formatFcfa(preview.totalFcfa)}
                      </span>
                      <span className="mt-0.5 text-[10px] font-medium text-ink-400">
                        Max {meta.maxWeightKg} kg
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ============================================================== */}
            {/* BLOC 3 : HEURE DE RAMASSAGE (Maintenant / Plus tard)           */}
            {/* ============================================================== */}
            <div className="space-y-2.5">
              <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">
                Heure de ramassage
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setScheduleMode('now')}
                  className={
                    scheduleMode === 'now'
                      ? 'flex items-center justify-center gap-2 rounded-xl border-2 border-ink-950 bg-ink-950 px-3 py-2.5 text-xs font-bold text-white'
                      : 'flex items-center justify-center gap-2 rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] px-3 py-2.5 text-xs font-semibold text-ink-700 hover:bg-white'
                  }
                >
                  <Clock className="h-4 w-4" />
                  <span>Maintenant</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScheduleMode('later')}
                  className={
                    scheduleMode === 'later'
                      ? 'flex items-center justify-center gap-2 rounded-xl border-2 border-ink-950 bg-ink-950 px-3 py-2.5 text-xs font-bold text-white'
                      : 'flex items-center justify-center gap-2 rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] px-3 py-2.5 text-xs font-semibold text-ink-700 hover:bg-white'
                  }
                >
                  <CalendarClock className="h-4 w-4" />
                  <span>Plus tard (programmer)</span>
                </button>
              </div>

              {scheduleMode === 'later' && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {SCHEDULE_SLOTS.map((slot) => {
                    const active = scheduledSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setScheduledSlot(slot)}
                        className={
                          active
                            ? 'rounded-xl border border-brand-500 bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700'
                            : 'rounded-xl border border-[#EAE6E0] bg-white px-3 py-2 text-xs font-medium text-ink-700 hover:border-brand-300'
                        }
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ============================================================== */}
            {/* BLOC 4 : SERVICES SUPPLÉMENTAIRES & PRIORITÉ LIVREUR           */}
            {/* ============================================================== */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">
                  Frais de priorité (trouver plus vite)
                </h2>
                <span className="rounded-pill bg-status-success-bg px-2.5 py-0.5 text-[11px] font-bold text-status-success-fg">
                  100 % livreur · 0 % commission
                </span>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {PRIORITY_FEE_OPTIONS.map((boost) => {
                  const isSelected = driverBoostFcfa === boost;
                  return (
                    <button
                      key={boost}
                      type="button"
                      onClick={() => setDriverBoostFcfa(boost)}
                      className={
                        isSelected
                          ? 'rounded-xl border-2 border-ink-950 bg-ink-950 px-2 py-2 font-mono text-xs font-bold text-white shadow-card transition-all'
                          : 'rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] px-2 py-2 font-mono text-xs font-semibold text-ink-700 transition-all hover:border-brand-300 hover:bg-brand-50/40'
                      }
                    >
                      {boost === 0 ? 'Standard' : `+${boost} F`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[11px] font-extrabold uppercase tracking-wider text-ink-500">
                  Services supplémentaires
                </h2>
                <Link href="/details" className="text-xs font-bold text-brand-600 hover:underline">
                  Photo &amp; note ›
                </Link>
              </div>

              <div className="space-y-2">
                <SpringToggle
                  checked={isCodEnabled}
                  onChange={() => setCodAmountFcfa(isCodEnabled ? 0 : 15000)}
                  label="Encaissement pour le vendeur"
                  description="200 F jusqu’à 20 000 F encaissés, puis +1 % au-delà"
                  badge={`+${formatFcfa(dynamicCodFeeFcfa)}`}
                />
                {isCodEnabled && (
                  <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50/40 px-3.5 py-2.5">
                    <label
                      htmlFor="inline-cod"
                      className="text-xs font-bold text-ink-700 whitespace-nowrap"
                    >
                      Montant à encaisser :
                    </label>
                    <input
                      id="inline-cod"
                      type="number"
                      min={500}
                      step={500}
                      value={codAmountFcfa}
                      onChange={(e) => setCodAmountFcfa(Number(e.target.value || 0))}
                      className="w-full rounded-lg border border-[#DCD7CF] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-ink-950 focus:border-brand-500 focus:outline-none"
                    />
                    <span className="font-mono text-xs font-bold text-ink-500">FCFA</span>
                  </div>
                )}

                <SpringToggle
                  checked={insuranceSelected || declaredValueFcfa >= 100_000}
                  onChange={toggleInsuranceSelected}
                  label="Assurance colis (1 %, min 200 F)"
                  description="Obligatoire dès 100 000 F de valeur déclarée · Retour jour même avant 20 h"
                  badge={`+${formatFcfa(dynamicInsurance.feeFcfa)}`}
                />
                {(insuranceSelected || declaredValueFcfa > 0) && (
                  <div className="space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <label
                        htmlFor="inline-declared-value"
                        className="text-xs font-bold text-ink-700 whitespace-nowrap"
                      >
                        Valeur du colis :
                      </label>
                      <input
                        id="inline-declared-value"
                        type="number"
                        min={0}
                        step={5000}
                        value={declaredValueFcfa}
                        onChange={(e) => setDeclaredValueFcfa(Number(e.target.value || 0))}
                        className="w-full rounded-lg border border-[#DCD7CF] bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-ink-950 focus:border-brand-500 focus:outline-none"
                      />
                      <span className="font-mono text-xs font-bold text-ink-500">FCFA</span>
                    </div>
                    {declaredValueFcfa >= 100_000 && (
                      <p className="text-[11px] font-bold text-brand-700">
                        Colis de valeur (≥ 100 000 F) : assurance obligatoire et retour obligatoire
                        le jour même avant 20 h si le destinataire est injoignable.
                      </p>
                    )}
                  </div>
                )}

                <SpringToggle
                  checked={roundTrip}
                  onChange={toggleRoundTrip}
                  label="Aller-retour"
                  description="Retour de documents signés ou d'un colis au départ"
                  badge="+60 %"
                />
                {isHeavyVehicle && (
                  <>
                    <SpringToggle
                      checked={loadingHelp}
                      onChange={toggleLoadingHelp}
                      label="Manutention (aide au chargement)"
                      description="2 000 F par aide · Bâchée, Fourgonnette et Camion"
                      badge={`+${formatFcfa(Math.max(1, handlingHelpers) * 2000)}`}
                    />
                    {loadingHelp && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-brand-200 bg-brand-50/40 px-3.5 py-2">
                        <span className="text-xs font-bold text-ink-700">Nombre d’aides :</span>
                        <div className="flex gap-1.5">
                          {[1, 2, 3].map((count) => (
                            <button
                              key={count}
                              type="button"
                              onClick={() => setHandlingHelpers(count)}
                              className={
                                handlingHelpers === count
                                  ? 'rounded-lg bg-ink-950 px-3 py-1 font-mono text-xs font-bold text-white'
                                  : 'rounded-lg border border-[#DCD7CF] bg-white px-3 py-1 font-mono text-xs font-semibold text-ink-700 hover:border-brand-400'
                              }
                            >
                              {count} aide{count > 1 ? 's' : ''}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
                <SpringToggle
                  checked={thermalBag}
                  onChange={toggleThermalBag}
                  label="Sac isotherme"
                  description="Transport protégé dans le sac de livraison"
                  badge="Inclus"
                />
              </div>

              <Link
                href="/details"
                className="flex items-center justify-between gap-3 rounded-xl border border-[#EAE6E0] bg-[#FAF8F5] px-4 py-3 text-xs transition-colors hover:border-brand-300 hover:bg-white"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Package className="h-4 w-4 shrink-0 text-brand-500" />
                  <span className="truncate font-semibold text-ink-950">
                    {category}
                    {note ? ` · ${note}` : ' · Ajouter une photo ou une note au livreur'}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />
              </Link>
            </div>

            {isLoading ? (
              <div className="boro-skeleton h-16 w-full rounded-2xl" />
            ) : (
              latestActive && (
                <Link
                  href={
                    latestActive.status === 'en_attente'
                      ? `/recherche?id=${latestActive.publicRef}`
                      : `/course?id=${latestActive.publicRef}`
                  }
                  className="boro-card-lift flex items-center justify-between gap-3 rounded-2xl border border-[#EAE4DC] bg-[#FAF8F5] p-3.5 hover:border-brand-300 hover:bg-white"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={latestActive.status} />
                      <span className="font-mono text-xs font-bold text-ink-500">
                        #{latestActive.publicRef}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-semibold text-ink-700">
                      {latestActive.driverName
                        ? `${latestActive.driverName} · ${latestActive.driverPlate ?? ''}`
                        : `${latestActive.pickup.commune} → ${latestActive.dropoff.commune}`}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-ink-400" />
                </Link>
              )
            )}
          </div>

          {/* Pied fixe : Prix garanti + détail dépliable + Suivant → Récapitulatif */}
          <div className="sticky bottom-0 z-20 border-t border-[#EAE6E0] bg-white/95 shadow-sheet backdrop-blur-xl">
            {showPriceDetail && (
              <div className="space-y-1.5 border-b border-[#F0ECE6] bg-[#FAF8F5] px-5 py-3 text-xs sm:px-6">
                <div className="flex justify-between">
                  <span className="text-ink-600">
                    Course {VEHICLE_META[vehicleType].label} ({activeQuote.billedKm} km ·{' '}
                    {DEFAULT_PRICING[vehicleType].includedKm} km inclus)
                  </span>
                  <span className="font-mono font-bold text-ink-950">
                    {formatFcfa(activeQuote.coursePriceFcfa)}
                  </span>
                </div>
                {activeQuote.longDistanceKm > 0 && (
                  <p className="text-[11px] font-medium text-emerald-700">
                    Réduction longue distance (-20 % au-delà de 20 km) appliquée sur{' '}
                    {activeQuote.longDistanceKm} km
                  </p>
                )}
                {activeQuote.extraStopsFcfa > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-600">
                      Arrêts supplémentaires ({extraStops.length})
                    </span>
                    <span className="font-mono font-bold text-ink-950">
                      +{formatFcfa(activeQuote.extraStopsFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.handlingFcfa > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-600">
                      Manutention ({effectiveHandlingHelpers} aide
                      {effectiveHandlingHelpers > 1 ? 's' : ''})
                    </span>
                    <span className="font-mono font-bold text-ink-950">
                      +{formatFcfa(activeQuote.handlingFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.roundTripFcfa > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-600">Aller-retour</span>
                    <span className="font-mono font-bold text-ink-950">
                      +{formatFcfa(activeQuote.roundTripFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.nightSurchargeFcfa > 0 && (
                  <div className="flex justify-between text-brand-600">
                    <span>Majoration nuit (22 h – 6 h · +20 %)</span>
                    <span className="font-mono font-bold">
                      +{formatFcfa(activeQuote.nightSurchargeFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.priorityFeeFcfa > 0 && (
                  <div className="flex justify-between text-status-success-fg">
                    <span>Frais de priorité (100 % livreur)</span>
                    <span className="font-mono font-bold">
                      +{formatFcfa(activeQuote.priorityFeeFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.rainBonusFcfa > 0 && (
                  <div className="flex justify-between text-blue-700">
                    <span>Bonus pluie zone active (100 % livreur)</span>
                    <span className="font-mono font-bold">
                      +{formatFcfa(activeQuote.rainBonusFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.insuranceFeeFcfa > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-600">
                      Assurance colis ({formatFcfa(declaredValueFcfa)})
                    </span>
                    <span className="font-mono font-bold text-ink-950">
                      +{formatFcfa(activeQuote.insuranceFeeFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.codFeeFcfa > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-600">
                      Frais d&apos;encaissement ({formatFcfa(codAmountFcfa)})
                    </span>
                    <span className="font-mono font-bold text-ink-950">
                      +{formatFcfa(activeQuote.codFeeFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.clientServiceFeeFcfa > 0 && (
                  <div className="flex justify-between">
                    <span className="text-ink-600">Frais de service client</span>
                    <span className="font-mono font-bold text-ink-950">
                      +{formatFcfa(activeQuote.clientServiceFeeFcfa)}
                    </span>
                  </div>
                )}
                {activeQuote.roundingAdjustmentFcfa > 0 && (
                  <div className="flex justify-between text-ink-500">
                    <span>Arrondi au multiple de 50 F supérieur</span>
                    <span className="font-mono font-semibold">
                      +{formatFcfa(activeQuote.roundingAdjustmentFcfa)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {activeQuote.rainModeActive && (
              <div className="border-b border-blue-200 bg-blue-50 px-5 py-2 text-xs font-bold text-blue-800 sm:px-6">
                Mode pluie actif sur cette zone : +{formatFcfa(activeQuote.rainBonusFcfa)} reversés
                à 100 % au livreur (inclus dans le total).
              </div>
            )}
            <div className="flex items-center justify-between gap-4 px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <PriceTag amountFcfa={activeQuote.totalFcfa} size="lg" className="font-mono" />
                  <button
                    type="button"
                    onClick={() => setShowPriceDetail((v) => !v)}
                    aria-expanded={showPriceDetail}
                    className="inline-flex items-center gap-1 rounded-pill bg-[#FAF8F5] px-2.5 py-1 text-[11px] font-bold text-brand-600 hover:bg-brand-50"
                  >
                    <span>Détail</span>
                    {showPriceDetail ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronUp className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
                <p className="truncate text-xs font-medium text-ink-500">
                  {hasCompleteRoute ? (
                    <>
                      {VEHICLE_META[vehicleType].label} ·{' '}
                      <span className="font-mono">{activeQuote.billedKm} km</span> ·{' '}
                      {totalStopsCount} arrêts
                    </>
                  ) : (
                    <>
                      Tarif de base · {VEHICLE_META[vehicleType].label} (
                      {DEFAULT_PRICING[vehicleType].includedKm} km inclus)
                    </>
                  )}
                </p>
              </div>
              <BigButton
                type="button"
                variant="primary"
                fullWidth={false}
                onClick={handleProceed}
                className="boro-btn-magnetic shrink-0 px-7"
              >
                Suivant
              </BigButton>
            </div>
          </div>
        </section>

        {/* Colonne droite : Grande carte interactive Abidjan + badge ville */}
        <section className="relative order-1 lg:order-2">
          <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-xl border border-[#EAE6E0] bg-white/95 px-4 py-2 text-sm font-extrabold text-ink-950 shadow-elevated backdrop-blur">
            Abidjan
          </div>
          <MapView
            mode="route"
            pickupPoint={pickupConfigured ? pickup.point : undefined}
            extraStopPoints={configuredExtraPoints}
            dropoffPoint={dropoffConfigured ? dropoff.point : undefined}
            pickupLabel={
              pickupConfigured
                ? `${pickup.commune}${pickup.landmarkText ? ` · ${pickup.landmarkText.slice(0, 22)}` : ''}`
                : undefined
            }
            dropoffLabel={
              dropoffConfigured
                ? `${dropoff.commune}${dropoff.landmarkText ? ` · ${dropoff.landmarkText.slice(0, 22)}` : ''}`
                : undefined
            }
            showRoute={hasCompleteRoute}
            showDriver={false}
            onRouteResolved={({ distanceMeters: roadDist, durationSeconds: roadDur }) => {
              setResolvedRouteMetrics(roadDist, roadDur);
            }}
            routeBadge={
              hasCompleteRoute
                ? `${activeQuote.billedKm} km · ${etaLabel}`
                : pickupConfigured
                  ? 'Choisissez maintenant le lieu de livraison'
                  : 'Indiquez votre départ et votre destination'
            }
            trafficBadge={
              scheduleMode === 'later'
                ? `Programmé : ${scheduledSlot}`
                : 'Ramassage immédiat · Abidjan'
            }
            heightClassName="h-[320px] rounded-none border-0 lg:h-[calc(100vh-64px)]"
          />
        </section>
      </div>

      {/* ==================================================================== */}
      {/* PANNEAU COULISSANT : DÉTAILS & DIMENSIONS VÉHICULES (Capture #3)     */}
      {/* ==================================================================== */}
      {showVehicleGuide && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            onClick={() => setShowVehicleGuide(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
          />
          <aside className="boro-toast-enter relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-elevated">
            <div className="flex items-center justify-between border-b border-[#EAE6E0] px-6 py-4">
              <div>
                <h2 className="text-lg font-extrabold text-ink-950">
                  Véhicules &amp; dimensions
                </h2>
                <p className="text-xs text-ink-500">
                  Choisissez selon la taille et le poids de votre colis
                </p>
              </div>
              <button
                type="button"
                aria-label="Fermer les détails véhicules"
                onClick={() => setShowVehicleGuide(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-[#FAF8F5]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 divide-y divide-[#F0ECE6] overflow-y-auto px-6 py-2">
              {VEHICLE_TYPES.map((type) => {
                const meta = VEHICLE_META[type];
                const fixedRule = DEFAULT_PRICING[type];
                const isCurrent = vehicleType === type;

                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => {
                      setVehicleType(type);
                      setShowVehicleGuide(false);
                    }}
                    className={
                      isCurrent
                        ? 'flex w-full items-center gap-4 py-4 text-left'
                        : 'flex w-full items-center gap-4 py-4 text-left transition-opacity hover:opacity-80'
                    }
                  >
                    <div className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-[#FAF8F5] p-1.5">
                      <VehicleIllustration type={type} className="h-14 w-20" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-base font-extrabold text-ink-950">{meta.label}</p>
                        <span className="font-mono text-xs font-bold text-brand-600">
                          Dès {formatFcfa(fixedRule.baseFcfa)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-sm text-ink-500">
                        {meta.maxDimensionsLabel}, jusqu&apos;à {meta.maxWeightKg} kg
                      </p>
                      <p className="mt-0.5 text-xs text-ink-400">
                        {meta.usage} · {fixedRule.includedKm} km inclus puis{' '}
                        {formatFcfa(fixedRule.perKmFcfa)}/km
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="border-t border-[#EAE6E0] p-4">
              <Link
                href="/vehicule"
                onClick={() => setShowVehicleGuide(false)}
                className="flex w-full items-center justify-center rounded-xl bg-[#FAF8F5] py-3 text-sm font-bold text-ink-950 hover:bg-brand-50 hover:text-brand-600"
              >
                Ouvrir le catalogue complet ›
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
