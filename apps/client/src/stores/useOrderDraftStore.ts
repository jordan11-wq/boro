'use client';

import type { FixedPriceVehicleType } from '@boro/core';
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

export const SCHEDULE_SLOTS = [
  "Aujourd'hui · 16:00",
  "Aujourd'hui · 18:00",
  'Demain · 09:00',
  'Demain · 14:00',
] as const;

export const ABIDJAN_ROUTE_PRESETS: readonly RoutePreset[] = [
  {
    id: 'yopougon-local',
    label: 'Yopougon Siporex → Niangon',
    pickup: {
      commune: 'Yopougon',
      landmarkText: 'Carrefour Siporex, pharmacie Siporex',
      contactName: 'Expéditeur',
      contactPhone: '+2250700000000',
      point: { lat: 5.3468, lng: -4.0695 },
    },
    dropoff: {
      commune: 'Yopougon',
      landmarkText: 'Niangon Nord, carrefour Sapeurs-Pompiers',
      contactName: 'Mariam Coulibaly',
      contactPhone: '+2250141998230',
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
      landmarkText: 'Carrefour Siporex, gare de Yopougon',
      contactName: 'Expéditeur',
      contactPhone: '+2250700000000',
      point: { lat: 5.3468, lng: -4.0695 },
    },
    dropoff: {
      commune: 'Adjamé',
      landmarkText: 'Liberté, face Forum des Marchés',
      contactName: 'Jean-Luc Aka',
      contactPhone: '+2250532109844',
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
      landmarkText: 'Zone 4, face pharmacie des Lagunes',
      contactName: 'Expéditeur',
      contactPhone: '+2250700000000',
      point: { lat: 5.3018, lng: -3.9962 },
    },
    dropoff: {
      commune: 'Cocody',
      landmarkText: 'Angré 8e Tranche, carrefour Gestoci, portail bleu',
      contactName: 'Yao Serge',
      contactPhone: '+2250544128933',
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
      landmarkText: 'Zone 4, rue Pierre-et-Marie-Curie',
      contactName: 'Expéditeur',
      contactPhone: '+2250700000000',
      point: { lat: 5.3018, lng: -3.9962 },
    },
    dropoff: {
      commune: 'Yopougon',
      landmarkText: 'Niangon, carrefour Sapeurs-Pompiers',
      contactName: 'Mariam Coulibaly',
      contactPhone: '+2250141998230',
      point: { lat: 5.3371, lng: -4.0752 },
    },
    distanceMeters: 15000,
    durationSeconds: 2100,
    etaLabel: '~35 min',
    nearbyDrivers: 9,
  },
];

const EXTRA_STOP_TEMPLATES: readonly DraftStop[] = [
  {
    commune: 'Plateau',
    landmarkText: 'Immeuble Postel 2001, boulevard Angoulvant',
    contactName: 'Kouassi Didier',
    contactPhone: '+2250709112233',
    point: { lat: 5.3267, lng: -4.0205 },
  },
  {
    commune: 'Treichville',
    landmarkText: 'Avenue 16, près du Grand Marché',
    contactName: 'Awa Koné',
    contactPhone: '+2250504556677',
    point: { lat: 5.2981, lng: -4.0067 },
  },
  {
    commune: 'Koumassi',
    landmarkText: 'Grand Carrefour, pharmacie de Koumassi',
    contactName: 'Ibrahim Touré',
    contactPhone: '+2250140778899',
    point: { lat: 5.2932, lng: -3.9566 },
  },
];

interface OrderDraftState {
  routePresetId: string;
  pickup: DraftStop;
  extraStops: DraftStop[];
  dropoff: DraftStop;
  distanceMeters: number;
  durationSeconds: number;
  etaLabel: string;
  nearbyDrivers: number;
  vehicleType: FixedPriceVehicleType;
  scheduleMode: 'now' | 'later';
  scheduledSlot: string;
  category: string;
  loadingHelp: boolean;
  roundTrip: boolean;
  thermalBag: boolean;
  codAmountFcfa: number;
  driverBoostFcfa: number;
  note: string;
  paymentMethod: PaymentMethod;
  payer: Payer;
  selectPreset: (presetId: string) => void;
  updateStop: (kind: 'pickup' | 'dropoff', patch: Partial<DraftStop>) => void;
  addExtraStop: () => void;
  removeExtraStop: (index: number) => void;
  updateExtraStop: (index: number, patch: Partial<DraftStop>) => void;
  setVehicleType: (vehicleType: FixedPriceVehicleType) => void;
  setScheduleMode: (mode: 'now' | 'later') => void;
  setScheduledSlot: (slot: string) => void;
  setCategory: (category: string) => void;
  toggleLoadingHelp: () => void;
  toggleRoundTrip: () => void;
  toggleThermalBag: () => void;
  setCodAmountFcfa: (amount: number) => void;
  setDriverBoostFcfa: (amount: number) => void;
  setNote: (note: string) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setPayer: (payer: Payer) => void;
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
  const chain = [pickup, ...extraStops, dropoff];
  let total = 0;
  for (let i = 0; i < chain.length - 1; i += 1) {
    total += estimateSegmentRoadMeters(chain[i]!.point, chain[i + 1]!.point);
  }
  return total;
}

const DEFAULT_PRESET = ABIDJAN_ROUTE_PRESETS[0]!;

export const useOrderDraftStore = create<OrderDraftState>((set) => ({
  routePresetId: DEFAULT_PRESET.id,
  pickup: { ...DEFAULT_PRESET.pickup },
  extraStops: [],
  dropoff: { ...DEFAULT_PRESET.dropoff },
  distanceMeters: DEFAULT_PRESET.distanceMeters,
  durationSeconds: DEFAULT_PRESET.durationSeconds,
  etaLabel: DEFAULT_PRESET.etaLabel,
  nearbyDrivers: DEFAULT_PRESET.nearbyDrivers,
  vehicleType: 'moto',
  scheduleMode: 'now',
  scheduledSlot: SCHEDULE_SLOTS[0],
  category: 'Vêtements',
  loadingHelp: false,
  roundTrip: false,
  thermalBag: false,
  codAmountFcfa: 0,
  driverBoostFcfa: 0,
  note: '',
  paymentMethod: 'especes',
  payer: 'expediteur',

  selectPreset: (presetId) => {
    const preset = ABIDJAN_ROUTE_PRESETS.find((p) => p.id === presetId) ?? DEFAULT_PRESET;
    set({
      routePresetId: preset.id,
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
      const distanceMeters = patch.point
        ? estimateTotalRouteMeters(nextPickup, state.extraStops, nextDropoff)
        : state.distanceMeters;
      const durationSeconds = Math.max(600, Math.round((distanceMeters / 1000) * 150));
      return {
        [kind]: nextStop,
        distanceMeters,
        durationSeconds,
        etaLabel: `~${Math.round(durationSeconds / 60)} min`,
      };
    }),

  addExtraStop: () =>
    set((state) => {
      if (state.extraStops.length >= MAX_EXTRA_STOPS) return state;
      const template =
        EXTRA_STOP_TEMPLATES[state.extraStops.length % EXTRA_STOP_TEMPLATES.length]!;
      const nextExtraStops = [...state.extraStops, { ...template }];
      const distanceMeters = estimateTotalRouteMeters(state.pickup, nextExtraStops, state.dropoff);
      const durationSeconds = Math.max(600, Math.round((distanceMeters / 1000) * 150));
      return {
        extraStops: nextExtraStops,
        distanceMeters,
        durationSeconds,
        etaLabel: `~${Math.round(durationSeconds / 60)} min`,
      };
    }),

  removeExtraStop: (index) =>
    set((state) => {
      const nextExtraStops = state.extraStops.filter((_, idx) => idx !== index);
      const preset = ABIDJAN_ROUTE_PRESETS.find((p) => p.id === state.routePresetId);
      const distanceMeters =
        nextExtraStops.length === 0 && preset
          ? preset.distanceMeters
          : estimateTotalRouteMeters(state.pickup, nextExtraStops, state.dropoff);
      const durationSeconds = Math.max(600, Math.round((distanceMeters / 1000) * 150));
      return {
        extraStops: nextExtraStops,
        distanceMeters,
        durationSeconds,
        etaLabel: `~${Math.round(durationSeconds / 60)} min`,
      };
    }),

  updateExtraStop: (index, patch) =>
    set((state) => {
      if (index < 0 || index >= state.extraStops.length) return state;
      const nextExtraStops = state.extraStops.map((s, idx) =>
        idx === index ? { ...s, ...patch } : s,
      );
      const distanceMeters = patch.point
        ? estimateTotalRouteMeters(state.pickup, nextExtraStops, state.dropoff)
        : state.distanceMeters;
      const durationSeconds = Math.max(600, Math.round((distanceMeters / 1000) * 150));
      return {
        extraStops: nextExtraStops,
        distanceMeters,
        durationSeconds,
        etaLabel: `~${Math.round(durationSeconds / 60)} min`,
      };
    }),

  setVehicleType: (vehicleType) => set({ vehicleType }),
  setScheduleMode: (scheduleMode) => set({ scheduleMode }),
  setScheduledSlot: (scheduledSlot) => set({ scheduledSlot }),
  setCategory: (category) => set({ category }),
  toggleLoadingHelp: () => set((s) => ({ loadingHelp: !s.loadingHelp })),
  toggleRoundTrip: () => set((s) => ({ roundTrip: !s.roundTrip })),
  toggleThermalBag: () => set((s) => ({ thermalBag: !s.thermalBag })),
  setCodAmountFcfa: (codAmountFcfa) =>
    set({
      codAmountFcfa: Number.isFinite(codAmountFcfa) ? Math.max(0, Math.round(codAmountFcfa)) : 0,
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

  loadFromOrder: (order) =>
    set({
      routePresetId: 'custom',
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
      vehicleType:
        order.vehicleType === 'camion' ? 'moto' : (order.vehicleType as FixedPriceVehicleType),
      scheduleMode: 'now',
      category: order.category || 'Colis',
      loadingHelp: false,
      roundTrip: false,
      thermalBag: false,
      codAmountFcfa: order.codAmountFcfa,
      driverBoostFcfa: 0,
      note: order.note ?? '',
      paymentMethod: order.paymentMethod,
      payer: order.payer,
    }),

  resetDraft: () =>
    set({
      routePresetId: DEFAULT_PRESET.id,
      pickup: { ...DEFAULT_PRESET.pickup },
      extraStops: [],
      dropoff: { ...DEFAULT_PRESET.dropoff },
      distanceMeters: DEFAULT_PRESET.distanceMeters,
      durationSeconds: DEFAULT_PRESET.durationSeconds,
      etaLabel: DEFAULT_PRESET.etaLabel,
      nearbyDrivers: DEFAULT_PRESET.nearbyDrivers,
      vehicleType: 'moto',
      scheduleMode: 'now',
      scheduledSlot: SCHEDULE_SLOTS[0],
      category: 'Vêtements',
      loadingHelp: false,
      roundTrip: false,
      thermalBag: false,
      codAmountFcfa: 0,
      driverBoostFcfa: 0,
      note: '',
      paymentMethod: 'especes',
      payer: 'expediteur',
    }),
}));
