'use client';

import type { VehicleType } from '@boro/core';
import { VEHICLE_META } from '@boro/core';
import type { GeoPoint, OrderRecord, Payer, PaymentMethod } from '@boro/core/data';
import { create } from 'zustand';

export interface DraftStop {
  commune: string;
  landmarkText: string;
  contactName: string;
  contactPhone: string;
  point: GeoPoint;
  hasLocationPhoto?: boolean;
  hasVoiceNote?: boolean;
}

export interface RoutePreset {
  id: string;
  label: string;
  pickup: DraftStop;
  dropoff: DraftStop;
  distanceMeters: number;
  durationSeconds: number;
  etaLabel: string;
  nearbyDrivers: number;
}

export const MAX_TOTAL_STOPS = 5;
export const MAX_EXTRA_STOPS = MAX_TOTAL_STOPS - 2;

export const ABIDJAN_CENTER_POINT: GeoPoint = { lat: 5.3364, lng: -4.0267 };

export const SCHEDULE_SLOTS = [
  "Aujourd'hui · 16:00",
  "Aujourd'hui · 18:00",
  'Demain · 09:00',
  'Demain · 14:00',
] as const;

export const ABIDJAN_ROUTE_PRESETS: readonly RoutePreset[] = [
  {
    id: 'yopougon-local',
    label: 'Yopougon → Niangon',
    pickup: {
      commune: 'Yopougon',
      landmarkText: 'Carrefour Siporex',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3468, lng: -4.0695 },
    },
    dropoff: {
      commune: 'Yopougon',
      landmarkText: 'Niangon Nord',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3342, lng: -4.0912 },
    },
    distanceMeters: 4000,
    durationSeconds: 840,
    etaLabel: '~14 min',
    nearbyDrivers: 16,
  },
  {
    id: 'yopougon-adjame',
    label: 'Yopougon → Adjamé',
    pickup: {
      commune: 'Yopougon',
      landmarkText: 'Carrefour Siporex',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3468, lng: -4.0695 },
    },
    dropoff: {
      commune: 'Adjamé',
      landmarkText: 'Liberté, Forum des Marchés',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3536, lng: -4.0229 },
    },
    distanceMeters: 8000,
    durationSeconds: 1320,
    etaLabel: '~22 min',
    nearbyDrivers: 14,
  },
  {
    id: 'marcory-cocody',
    label: 'Marcory → Cocody',
    pickup: {
      commune: 'Marcory',
      landmarkText: 'Zone 4',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3018, lng: -3.9962 },
    },
    dropoff: {
      commune: 'Cocody',
      landmarkText: 'Angré 8e Tranche',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3885, lng: -3.9871 },
    },
    distanceMeters: 10000,
    durationSeconds: 1560,
    etaLabel: '~26 min',
    nearbyDrivers: 12,
  },
  {
    id: 'marcory-yopougon',
    label: 'Marcory → Yopougon',
    pickup: {
      commune: 'Marcory',
      landmarkText: 'Zone 4',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3018, lng: -3.9962 },
    },
    dropoff: {
      commune: 'Yopougon',
      landmarkText: 'Niangon',
      contactName: '',
      contactPhone: '',
      point: { lat: 5.3371, lng: -4.0752 },
    },
    distanceMeters: 15000,
    durationSeconds: 2100,
    etaLabel: '~35 min',
    nearbyDrivers: 9,
  },
];

function createEmptyStop(): DraftStop {
  return {
    commune: '',
    landmarkText: '',
    contactName: '',
    contactPhone: '',
    point: { ...ABIDJAN_CENTER_POINT },
  };
}

interface OrderDraftState {
  routePresetId: string;
  pickupConfigured: boolean;
  dropoffConfigured: boolean;
  pickup: DraftStop;
  extraStops: DraftStop[];
  dropoff: DraftStop;
  distanceMeters: number;
  durationSeconds: number;
  etaLabel: string;
  nearbyDrivers: number;
  vehicleType: VehicleType;
  scheduleMode: 'now' | 'later';
  scheduledSlot: string;
  category: string;
  loadingHelp: boolean;
  handlingHelpers: number;
  roundTrip: boolean;
  thermalBag: boolean;
  codAmountFcfa: number;
  declaredValueFcfa: number;
  insuranceSelected: boolean;
  driverBoostFcfa: number;
  note: string;
  paymentMethod: PaymentMethod;
  payer: Payer;
  selectPreset: (presetId: string) => void;
  updateStop: (kind: 'pickup' | 'dropoff', patch: Partial<DraftStop>) => void;
  clearStop: (kind: 'pickup' | 'dropoff') => void;
  addExtraStop: () => void;
  removeExtraStop: (index: number) => void;
  updateExtraStop: (index: number, patch: Partial<DraftStop>) => void;
  setVehicleType: (vehicleType: VehicleType) => void;
  setScheduleMode: (mode: 'now' | 'later') => void;
  setScheduledSlot: (slot: string) => void;
  setCategory: (category: string) => void;
  toggleLoadingHelp: () => void;
  setHandlingHelpers: (count: number) => void;
  toggleRoundTrip: () => void;
  toggleThermalBag: () => void;
  setCodAmountFcfa: (amount: number) => void;
  setDeclaredValueFcfa: (amount: number) => void;
  toggleInsuranceSelected: () => void;
  setDriverBoostFcfa: (amount: number) => void;
  setNote: (note: string) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setPayer: (payer: Payer) => void;
  setResolvedRouteMetrics: (distanceMeters: number, durationSeconds: number) => void;
  loadFromOrder: (order: OrderRecord) => void;
  resetDraft: () => void;
}

function estimateSegmentRoadMeters(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const r = 6_371_000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  const straightMeters = 2 * r * Math.asin(Math.min(1, Math.sqrt(h)));
  const roadMeters = Math.round((straightMeters * 1.35) / 100) * 100;
  return Math.max(1500, roadMeters);
}

function estimateTotalRouteMeters(
  pickup: DraftStop,
  extraStops: DraftStop[],
  dropoff: DraftStop,
): number {
  const configuredExtras = extraStops.filter((s) => Boolean(s.landmarkText.trim()));
  const chain = [pickup, ...configuredExtras, dropoff];
  let total = 0;
  for (let i = 0; i < chain.length - 1; i += 1) {
    total += estimateSegmentRoadMeters(chain[i]!.point, chain[i + 1]!.point);
  }
  return total;
}

function computeRouteMetrics(
  pickupConfigured: boolean,
  dropoffConfigured: boolean,
  pickup: DraftStop,
  extraStops: DraftStop[],
  dropoff: DraftStop,
) {
  if (!pickupConfigured || !dropoffConfigured) {
    return { distanceMeters: 0, durationSeconds: 0, etaLabel: '' };
  }
  const distanceMeters = estimateTotalRouteMeters(pickup, extraStops, dropoff);
  const durationSeconds = Math.max(600, Math.round((distanceMeters / 1000) * 150));
  return {
    distanceMeters,
    durationSeconds,
    etaLabel: `~${Math.round(durationSeconds / 60)} min`,
  };
}

export const useOrderDraftStore = create<OrderDraftState>((set) => ({
  routePresetId: '',
  pickupConfigured: false,
  dropoffConfigured: false,
  pickup: createEmptyStop(),
  extraStops: [],
  dropoff: createEmptyStop(),
  distanceMeters: 0,
  durationSeconds: 0,
  etaLabel: '',
  nearbyDrivers: 0,
  vehicleType: 'moto',
  scheduleMode: 'now',
  scheduledSlot: SCHEDULE_SLOTS[0],
  category: 'Vêtements',
  loadingHelp: false,
  handlingHelpers: 0,
  roundTrip: false,
  thermalBag: false,
  codAmountFcfa: 0,
  declaredValueFcfa: 0,
  insuranceSelected: false,
  driverBoostFcfa: 0,
  note: '',
  paymentMethod: 'especes',
  payer: 'expediteur',

  selectPreset: (presetId) => {
    const preset = ABIDJAN_ROUTE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    set({
      routePresetId: preset.id,
      pickupConfigured: true,
      dropoffConfigured: true,
      pickup: { ...preset.pickup },
      extraStops: [],
      dropoff: { ...preset.dropoff },
      distanceMeters: preset.distanceMeters,
      durationSeconds: preset.durationSeconds,
      etaLabel: preset.etaLabel,
      nearbyDrivers: preset.nearbyDrivers,
    });
  },

  updateStop: (kind, patch) =>
    set((state) => {
      const nextStop = { ...state[kind], ...patch };
      const nextPickup = kind === 'pickup' ? nextStop : state.pickup;
      const nextDropoff = kind === 'dropoff' ? nextStop : state.dropoff;
      const isAddressPatch =
        patch.point !== undefined ||
        patch.landmarkText !== undefined ||
        patch.commune !== undefined;
      const hasAddress = Boolean(nextStop.landmarkText.trim() || nextStop.commune.trim());

      const nextPickupConfigured =
        kind === 'pickup'
          ? isAddressPatch
            ? hasAddress
            : state.pickupConfigured
          : state.pickupConfigured;
      const nextDropoffConfigured =
        kind === 'dropoff'
          ? isAddressPatch
            ? hasAddress
            : state.dropoffConfigured
          : state.dropoffConfigured;

      const metrics = computeRouteMetrics(
        nextPickupConfigured,
        nextDropoffConfigured,
        nextPickup,
        state.extraStops,
        nextDropoff,
      );

      return {
        routePresetId: isAddressPatch ? 'custom' : state.routePresetId,
        pickupConfigured: nextPickupConfigured,
        dropoffConfigured: nextDropoffConfigured,
        [kind]: nextStop,
        ...metrics,
      };
    }),

  clearStop: (kind) =>
    set((state) => {
      const empty = createEmptyStop();
      const nextPickup = kind === 'pickup' ? empty : state.pickup;
      const nextDropoff = kind === 'dropoff' ? empty : state.dropoff;
      const nextPickupConfigured = kind === 'pickup' ? false : state.pickupConfigured;
      const nextDropoffConfigured = kind === 'dropoff' ? false : state.dropoffConfigured;
      const metrics = computeRouteMetrics(
        nextPickupConfigured,
        nextDropoffConfigured,
        nextPickup,
        state.extraStops,
        nextDropoff,
      );
      return {
        routePresetId: 'custom',
        pickupConfigured: nextPickupConfigured,
        dropoffConfigured: nextDropoffConfigured,
        [kind]: empty,
        ...metrics,
      };
    }),

  addExtraStop: () =>
    set((state) => {
      if (state.extraStops.length >= MAX_EXTRA_STOPS) return state;
      const nextExtraStops = [...state.extraStops, createEmptyStop()];
      const metrics = computeRouteMetrics(
        state.pickupConfigured,
        state.dropoffConfigured,
        state.pickup,
        nextExtraStops,
        state.dropoff,
      );
      return {
        extraStops: nextExtraStops,
        ...metrics,
      };
    }),

  removeExtraStop: (index) =>
    set((state) => {
      const nextExtraStops = state.extraStops.filter((_, idx) => idx !== index);
      const metrics = computeRouteMetrics(
        state.pickupConfigured,
        state.dropoffConfigured,
        state.pickup,
        nextExtraStops,
        state.dropoff,
      );
      return {
        extraStops: nextExtraStops,
        ...metrics,
      };
    }),

  updateExtraStop: (index, patch) =>
    set((state) => {
      if (index < 0 || index >= state.extraStops.length) return state;
      const nextExtraStops = state.extraStops.map((s, idx) =>
        idx === index ? { ...s, ...patch } : s,
      );
      const metrics = computeRouteMetrics(
        state.pickupConfigured,
        state.dropoffConfigured,
        state.pickup,
        nextExtraStops,
        state.dropoff,
      );
      return {
        extraStops: nextExtraStops,
        ...metrics,
      };
    }),

  setVehicleType: (vehicleType) =>
    set((state) => ({
      vehicleType,
      ...(VEHICLE_META[vehicleType].isHeavy
        ? {}
        : { loadingHelp: false, handlingHelpers: 0 }),
      ...(state.loadingHelp && VEHICLE_META[vehicleType].isHeavy && state.handlingHelpers === 0
        ? { handlingHelpers: 1 }
        : {}),
    })),
  setScheduleMode: (scheduleMode) => set({ scheduleMode }),
  setScheduledSlot: (scheduledSlot) => set({ scheduledSlot }),
  setCategory: (category) => set({ category }),
  toggleLoadingHelp: () =>
    set((s) => {
      if (!VEHICLE_META[s.vehicleType].isHeavy) {
        return { loadingHelp: false, handlingHelpers: 0 };
      }
      const next = !s.loadingHelp;
      return { loadingHelp: next, handlingHelpers: next ? Math.max(1, s.handlingHelpers) : 0 };
    }),
  setHandlingHelpers: (count) =>
    set((s) => {
      if (!VEHICLE_META[s.vehicleType].isHeavy) {
        return { loadingHelp: false, handlingHelpers: 0 };
      }
      const safe = Math.max(0, Math.min(4, Math.round(count)));
      return { handlingHelpers: safe, loadingHelp: safe > 0 };
    }),
  toggleRoundTrip: () => set((s) => ({ roundTrip: !s.roundTrip })),
  toggleThermalBag: () => set((s) => ({ thermalBag: !s.thermalBag })),
  setCodAmountFcfa: (codAmountFcfa) =>
    set({
      codAmountFcfa: Number.isFinite(codAmountFcfa) ? Math.max(0, Math.round(codAmountFcfa)) : 0,
    }),
  setDeclaredValueFcfa: (declaredValueFcfa) =>
    set((state) => {
      const safe = Number.isFinite(declaredValueFcfa) ? Math.max(0, Math.round(declaredValueFcfa)) : 0;
      return {
        declaredValueFcfa: safe,
        insuranceSelected: safe >= 100_000 ? true : safe === 0 ? false : state.insuranceSelected,
      };
    }),
  toggleInsuranceSelected: () =>
    set((state) => {
      if (state.declaredValueFcfa >= 100_000) {
        return { insuranceSelected: true };
      }
      const next = !state.insuranceSelected;
      return {
        insuranceSelected: next,
        declaredValueFcfa: next && state.declaredValueFcfa === 0 ? 50_000 : state.declaredValueFcfa,
      };
    }),
  setDriverBoostFcfa: (driverBoostFcfa) =>
    set({
      driverBoostFcfa: Number.isFinite(driverBoostFcfa)
        ? Math.max(0, Math.round(driverBoostFcfa))
        : 0,
    }),
  setNote: (note) => set({ note }),
  setPaymentMethod: (paymentMethod) => set({ paymentMethod }),
  setPayer: (payer) => set({ payer }),
  setResolvedRouteMetrics: (distanceMeters, durationSeconds) =>
    set((state) => {
      if (!state.pickupConfigured || !state.dropoffConfigured) return state;
      const safeDist = Math.max(500, Math.round(distanceMeters));
      const safeDur = Math.max(300, Math.round(durationSeconds));
      return {
        distanceMeters: safeDist,
        durationSeconds: safeDur,
        etaLabel: `~${Math.max(5, Math.round(safeDur / 60))} min`,
      };
    }),

  loadFromOrder: (order) =>
    set({
      routePresetId: 'custom',
      pickupConfigured: true,
      dropoffConfigured: true,
      pickup: {
        commune: order.pickup.commune,
        landmarkText: order.pickup.landmarkText,
        contactName: order.pickup.contactName,
        contactPhone: order.pickup.contactPhone,
        point: order.pickup.point,
      },
      extraStops: [],
      dropoff: {
        commune: order.dropoff.commune,
        landmarkText: order.dropoff.landmarkText,
        contactName: order.dropoff.contactName,
        contactPhone: order.dropoff.contactPhone,
        point: order.dropoff.point,
      },
      distanceMeters: order.distanceMeters,
      durationSeconds: order.durationSeconds,
      etaLabel: `~${Math.max(10, Math.round(order.durationSeconds / 60))} min`,
      vehicleType: order.vehicleType,
      scheduleMode: 'now',
      category: order.category || 'Colis',
      loadingHelp: false,
      handlingHelpers: 0,
      roundTrip: false,
      thermalBag: false,
      codAmountFcfa: order.codAmountFcfa,
      declaredValueFcfa: order.priceBreakdown?.declaredValueFcfa ?? 0,
      insuranceSelected: Boolean(order.priceBreakdown?.insuranceApplied),
      driverBoostFcfa: 0,
      note: order.note ?? '',
      paymentMethod: order.paymentMethod,
      payer: order.payer,
    }),

  resetDraft: () =>
    set({
      routePresetId: '',
      pickupConfigured: false,
      dropoffConfigured: false,
      pickup: createEmptyStop(),
      extraStops: [],
      dropoff: createEmptyStop(),
      distanceMeters: 0,
      durationSeconds: 0,
      etaLabel: '',
      nearbyDrivers: 0,
      vehicleType: 'moto',
      scheduleMode: 'now',
      scheduledSlot: SCHEDULE_SLOTS[0],
      category: 'Vêtements',
      loadingHelp: false,
      handlingHelpers: 0,
      roundTrip: false,
      thermalBag: false,
      codAmountFcfa: 0,
      declaredValueFcfa: 0,
      insuranceSelected: false,
      driverBoostFcfa: 0,
      note: '',
      paymentMethod: 'especes',
      payer: 'expediteur',
    }),
}));
