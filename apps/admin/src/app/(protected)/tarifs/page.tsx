'use client';

import {
  DEFAULT_PRICING_CATALOG,
  GRAND_ABIDJAN_COMMUNES,
  MAX_COMMISSION_PCT,
  PRIORITY_FEE_OPTIONS,
  computeQuote,
  formatFcfa,
  type CommissionPromotionConfig,
  type CommissionRuleConfig,
  type PriceBreakdown,
  type PricingCatalogConfig,
  type PricingSettingsConfig,
  type RainModeZoneConfig,
  type SurchargeConfig,
  type VehiclePricingConfig,
} from '@boro/core';
import type { BoroSupabaseDataClient } from '@boro/core/data';
import { Button, Card, PriceTag, StatusBadge } from '@boro/ui';
import {
  Calculator,
  CheckCircle2,
  CloudRain,
  History,
  Percent,
  Plus,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { AdminShell } from '@/components/AdminShell';
import { useAdminData } from '@/providers/AdminProviders';

type TabKey = 'vehicles' | 'surcharges' | 'rain' | 'promos' | 'simulator' | 'history';

interface PricingChangeLogEntry {
  id: string;
  tableName: string;
  recordKey: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  changedBy: string | null;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
  createdAt: string;
}

interface UntypedTableQuery {
  select: (columns: string) => {
    order: (col: string, opts?: { ascending?: boolean }) => Promise<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>;
    limit?: (n: number) => Promise<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>;
  } & Promise<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>;
  upsert: (
    values: Record<string, unknown> | Record<string, unknown>[],
    opts?: { onConflict?: string },
  ) => Promise<{ error: { message: string } | null }>;
  insert: (
    values: Record<string, unknown>,
  ) => Promise<{ error: { message: string } | null }>;
  update: (values: Record<string, unknown>) => {
    eq: (col: string, val: string) => Promise<{ error: { message: string } | null }>;
  };
}

interface UntypedSupabase {
  from: (table: string) => UntypedTableQuery;
}

function getUntypedSb(data: unknown): UntypedSupabase | null {
  const sb = (data as Partial<BoroSupabaseDataClient>)?.supabase;
  if (!sb) return null;
  return sb as unknown as UntypedSupabase;
}

function cloneDefaultCatalog(): {
  vehicles: VehiclePricingConfig[];
  commissions: Record<string, CommissionRuleConfig>;
  surcharges: SurchargeConfig[];
  settings: PricingSettingsConfig;
} {
  return {
    vehicles: Object.values(DEFAULT_PRICING_CATALOG.vehicles).map((v) => ({ ...v })),
    commissions: Object.fromEntries(
      Object.entries(DEFAULT_PRICING_CATALOG.commissions).map(([k, v]) => [k, { ...v }]),
    ),
    surcharges: Object.values(DEFAULT_PRICING_CATALOG.surcharges).map((s) => ({
      ...s,
      options: [...s.options],
    })),
    settings: { ...DEFAULT_PRICING_CATALOG.settings },
  };
}

const RECIPIENT_LABELS: Record<SurchargeConfig['recipient'], string> = {
  driver_commissionable: 'Livreur (commission appliquée)',
  driver_100pct: '100 % Livreur (0 % commission)',
  platform_100pct: '100 % Plateforme',
};

const SETTING_META: Array<{
  key: keyof PricingSettingsConfig;
  dbKey: string;
  label: string;
  unit?: string;
  type: 'number' | 'boolean';
  step?: number;
}> = [
  { key: 'roundingStepFcfa', dbKey: 'rounding_step_fcfa', label: 'Arrondi client supérieur', unit: 'FCFA', type: 'number', step: 50 },
  { key: 'longDistanceThresholdKm', dbKey: 'long_distance_threshold_km', label: 'Seuil longue distance', unit: 'km', type: 'number', step: 1 },
  { key: 'longDistanceDiscountPct', dbKey: 'long_distance_discount_pct', label: 'Réduction longue distance', unit: '%', type: 'number', step: 1 },
  { key: 'nightStartHour', dbKey: 'night_start_hour', label: 'Début tarif de nuit (Abidjan)', unit: 'h', type: 'number', step: 1 },
  { key: 'nightEndHour', dbKey: 'night_end_hour', label: 'Fin tarif de nuit (Abidjan)', unit: 'h', type: 'number', step: 1 },
  { key: 'nightSurchargePct', dbKey: 'night_surcharge_pct', label: 'Majoration de nuit', unit: '%', type: 'number', step: 1 },
  { key: 'waitingFreeMinutes', dbKey: 'waiting_free_minutes', label: 'Attente gratuite par arrêt', unit: 'min', type: 'number', step: 1 },
  { key: 'waitingStepMinutes', dbKey: 'waiting_step_minutes', label: 'Tranche facturation attente', unit: 'min', type: 'number', step: 1 },
  { key: 'minWalletBalanceFcfa', dbKey: 'min_wallet_balance_fcfa', label: 'Seuil blocage portefeuille livreur', unit: 'FCFA', type: 'number', step: 500 },
  { key: 'minPayoutFcfa', dbKey: 'min_payout_fcfa', label: 'Retrait minimum livreur', unit: 'FCFA', type: 'number', step: 500 },
  { key: 'codPayoutDelayDays', dbKey: 'cod_payout_delay_days', label: 'Délai reversement COD vendeur (0=J0, 1=J+1)', unit: 'j', type: 'number', step: 1 },
  { key: 'momoFeePct', dbKey: 'momo_fee_pct', label: 'Frais Mobile Money moyens', unit: '%', type: 'number', step: 0.1 },
  { key: 'maxDriverCancelsBeforeSuspend', dbKey: 'max_driver_cancels_before_suspend', label: 'Seuil annulations livreur avant suspension', unit: 'courses', type: 'number', step: 1 },
  { key: 'absorbMomoFees', dbKey: 'absorb_momo_fees', label: 'Frais Mobile Money absorbés par la plateforme', type: 'boolean' },
  { key: 'dailySubscriptionEnabled', dbKey: 'daily_subscription_enabled', label: 'Mode abonnement journalier livreur (0 % commission) activé', type: 'boolean' },
  { key: 'insuranceMandatoryThresholdFcfa', dbKey: 'insurance_mandatory_threshold_fcfa', label: 'Seuil assurance colis obligatoire (colis de valeur)', unit: 'FCFA', type: 'number', step: 10000 },
  { key: 'insuranceRatePct', dbKey: 'insurance_rate_pct', label: 'Taux assurance colis (% valeur déclarée)', unit: '%', type: 'number', step: 0.5 },
  { key: 'insuranceMinFcfa', dbKey: 'insurance_min_fcfa', label: 'Montant minimum assurance colis', unit: 'FCFA', type: 'number', step: 50 },
  { key: 'valueParcelReturnCutoffHour', dbKey: 'value_parcel_return_cutoff_hour', label: 'Heure limite retour jour même (colis de valeur)', unit: 'h', type: 'number', step: 1 },
  { key: 'rainBonusDefaultFcfa', dbKey: 'rain_bonus_default_fcfa', label: 'Bonus pluie par défaut (moto / tricycle)', unit: 'FCFA', type: 'number', step: 50 },
  { key: 'minDeliveryAttemptsBeforeReturn', dbKey: 'min_delivery_attempts_before_return', label: 'Tentatives d’appel min. avant retour expéditeur', unit: 'essais', type: 'number', step: 1 },
];

export default function AdminPricingPage() {
  const data = useAdminData();
  const defaults = useMemo(() => cloneDefaultCatalog(), []);

  const [activeTab, setActiveTab] = useState<TabKey>('vehicles');
  const [vehicles, setVehicles] = useState<VehiclePricingConfig[]>(defaults.vehicles);
  const [commissions, setCommissions] = useState<Record<string, CommissionRuleConfig>>(
    defaults.commissions,
  );
  const [surcharges, setSurcharges] = useState<SurchargeConfig[]>(defaults.surcharges);
  const [settings, setSettings] = useState<PricingSettingsConfig>(defaults.settings);
  const [rainZones, setRainZones] = useState<RainModeZoneConfig[]>(() =>
    GRAND_ABIDJAN_COMMUNES.map((commune) => ({ commune, active: false, bonusFcfa: 200 })),
  );
  const [promotions, setPromotions] = useState<CommissionPromotionConfig[]>([]);
  const [changeLog, setChangeLog] = useState<PricingChangeLogEntry[]>([]);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Formulaire ajout nouveau véhicule sans toucher au code
  const [showAddVehicle, setShowAddVehicle] = useState(false);
  const [newVehicle, setNewVehicle] = useState({
    code: '',
    name: '',
    description: '',
    lengthCm: 180,
    widthCm: 130,
    heightCm: 120,
    maxWeightKg: 500,
    basePriceFcfa: 5000,
    includedKm: 4,
    pricePerKmFcfa: 350,
    minPriceFcfa: 5000,
    isHeavy: false,
    waitingFeePer5MinFcfa: 100,
    cancelFeeFcfa: 300,
    dailySubscriptionFcfa: 1500,
    returnFeeFcfa: 500,
    commissionPct: 14,
  });

  // Formulaire nouvelle promo de commission
  const [newPromo, setNewPromo] = useState({
    name: 'Lancement Abidjan 0 %',
    vehicleCode: '',
    commissionType: 'percent' as 'percent' | 'fixed',
    value: 0,
    startsAt: new Date().toISOString().slice(0, 16),
    endsAt: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 16),
    firstNOrders: '',
  });

  // Simulateur de prix
  const [simVehicle, setSimVehicle] = useState('moto');
  const [simDistanceKm, setSimDistanceKm] = useState(8);
  const [simExtraStops, setSimExtraStops] = useState(0);
  const [simWaitingMin, setSimWaitingMin] = useState(0);
  const [simHandlingHelpers, setSimHandlingHelpers] = useState(0);
  const [simNight, setSimNight] = useState(false);
  const [simRain, setSimRain] = useState(false);
  const [simDriverSub, setSimDriverSub] = useState(false);
  const [simReturn, setSimReturn] = useState(false);
  const [simDeclaredValue, setSimDeclaredValue] = useState(0);
  const [simInsurance, setSimInsurance] = useState(false);
  const [simPriorityFcfa, setSimPriorityFcfa] = useState(0);
  const [simCodFcfa, setSimCodFcfa] = useState(0);
  const [simServerQuote, setSimServerQuote] = useState<PriceBreakdown | null>(null);
  const [simLoading, setSimLoading] = useState(false);

  const loadAllFromDb = useCallback(async () => {
    const sb = getUntypedSb(data);
    if (!sb) return;

    const [vehRes, commRes, surRes, setRes, promoRes, rainRes, logRes] = await Promise.all([
      sb.from('vehicle_types').select('*').order('sort_order', { ascending: true }),
      sb.from('commission_rules').select('*'),
      sb.from('surcharges').select('*').order('code', { ascending: true }),
      sb.from('pricing_settings').select('*'),
      sb.from('commission_promotions').select('*').order('created_at', { ascending: false }),
      sb.from('rain_mode_zones').select('*').order('commune', { ascending: true }),
      sb.from('pricing_change_log').select('*').order('created_at', { ascending: false }),
    ]);

    if (vehRes.data && vehRes.data.length > 0) {
      setVehicles(
        vehRes.data.map((r, idx) => ({
          code: String(r.code),
          name: String(r.name),
          icon: String(r.icon ?? r.code),
          description: String(r.description ?? ''),
          lengthCm: Number(r.length_cm ?? 50),
          widthCm: Number(r.width_cm ?? 40),
          heightCm: Number(r.height_cm ?? 40),
          maxWeightKg: Number(r.max_weight_kg ?? 20),
          basePriceFcfa: Number(r.base_price_fcfa ?? 1000),
          includedKm: Number(r.included_km ?? 3),
          pricePerKmFcfa: Number(r.price_per_km_fcfa ?? 200),
          minPriceFcfa: Number(r.min_price_fcfa ?? 1000),
          isHeavy: Boolean(r.is_heavy),
          waitingFeePer5MinFcfa: Number(r.waiting_fee_per_5min_fcfa ?? 100),
          cancelFeeFcfa: Number(r.cancel_fee_fcfa ?? 300),
          dailySubscriptionFcfa: Number(r.daily_subscription_fcfa ?? 1000),
          returnFeeFcfa: Number(r.return_fee_fcfa ?? 500),
          active: Boolean(r.active ?? true),
          sortOrder: Number(r.sort_order ?? idx + 1),
        })),
      );
    }

    if (rainRes.data && rainRes.data.length > 0) {
      setRainZones(
        rainRes.data.map((r) => ({
          commune: String(r.commune),
          active: Boolean(r.active),
          bonusFcfa: Number(r.bonus_fcfa ?? 200),
        })),
      );
    }

    if (commRes.data && commRes.data.length > 0) {
      const nextComm: Record<string, CommissionRuleConfig> = {};
      for (const r of commRes.data) {
        const code = String(r.vehicle_code);
        nextComm[code] = {
          vehicleCode: code,
          commissionType: r.commission_type === 'fixed' ? 'fixed' : 'percent',
          value: Number(r.value ?? 15),
          active: Boolean(r.active ?? true),
        };
      }
      setCommissions((prev) => ({ ...prev, ...nextComm }));
    }

    if (surRes.data && surRes.data.length > 0) {
      setSurcharges(
        surRes.data.map((r) => ({
          code: String(r.code),
          label: String(r.label ?? r.code),
          recipient:
            r.recipient === 'driver_100pct' || r.recipient === 'platform_100pct'
              ? r.recipient
              : 'driver_commissionable',
          amountFcfa: Number(r.amount_fcfa ?? 0),
          percentRate: Number(r.percent_rate ?? 0),
          thresholdFcfa: Number(r.threshold_fcfa ?? 0),
          heavyOnly: Boolean(r.heavy_only),
          options: Array.isArray(r.options_json) ? (r.options_json as number[]) : [],
          active: Boolean(r.active ?? true),
        })),
      );
    }

    if (setRes.data && setRes.data.length > 0) {
      const byDbKey = new Map(setRes.data.map((r) => [String(r.key), r.value]));
      setSettings((prev) => {
        const next = { ...prev };
        for (const item of SETTING_META) {
          if (!byDbKey.has(item.dbKey)) continue;
          const rawVal = byDbKey.get(item.dbKey);
          if (item.type === 'boolean') {
            next[item.key] = (rawVal === true || rawVal === 'true') as never;
          } else {
            const num = Number(rawVal);
            if (Number.isFinite(num)) {
              next[item.key] = num as never;
            }
          }
        }
        return next;
      });
    }

    if (promoRes.data) {
      setPromotions(
        promoRes.data.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          vehicleCode: r.vehicle_code ? String(r.vehicle_code) : null,
          commissionType: r.commission_type === 'fixed' ? 'fixed' : 'percent',
          value: Number(r.value ?? 0),
          startsAt: String(r.starts_at),
          endsAt: String(r.ends_at),
          firstNOrders: r.first_n_orders != null ? Number(r.first_n_orders) : null,
          active: Boolean(r.active ?? true),
        })),
      );
    }

    if (logRes.data) {
      setChangeLog(
        logRes.data.slice(0, 50).map((r) => ({
          id: String(r.id),
          tableName: String(r.table_name),
          recordKey: String(r.record_key),
          action: (r.action === 'INSERT' || r.action === 'DELETE' ? r.action : 'UPDATE'),
          changedBy: r.changed_by ? String(r.changed_by) : null,
          oldData: (r.old_data as Record<string, unknown> | null) ?? null,
          newData: (r.new_data as Record<string, unknown> | null) ?? null,
          createdAt: String(r.created_at),
        })),
      );
    }
  }, [data]);

  useEffect(() => {
    void loadAllFromDb();
  }, [loadAllFromDb]);

  // Catalogue courant en mémoire pour aperçu immédiat du simulateur
  const liveCatalog: PricingCatalogConfig = useMemo(
    () => ({
      vehicles: Object.fromEntries(vehicles.map((v) => [v.code, v])),
      commissions,
      surcharges: Object.fromEntries(surcharges.map((s) => [s.code, s])),
      settings,
      promotions,
      rainZones,
    }),
    [vehicles, commissions, surcharges, settings, promotions, rainZones],
  );

  const localSimQuote = useMemo(() => {
    const dt = new Date(simNight ? '2026-12-11T23:00:00Z' : '2026-12-11T14:00:00Z');
    return computeQuote(
      simVehicle,
      Math.round(simDistanceKm * 1000),
      {
        extraStops: simExtraStops,
        waitingMinutes: simWaitingMin,
        handlingHelpers: simHandlingHelpers,
        priorityFeeFcfa: simPriorityFcfa,
        codAmountFcfa: simCodFcfa,
        rainMode: simRain,
        driverSubscriptionActive: simDriverSub,
        returnToSender: simReturn,
        declaredValueFcfa: simDeclaredValue,
        insuranceSelected: simInsurance,
      },
      dt,
      liveCatalog,
    );
  }, [
    simVehicle,
    simDistanceKm,
    simExtraStops,
    simWaitingMin,
    simHandlingHelpers,
    simNight,
    simRain,
    simDriverSub,
    simReturn,
    simDeclaredValue,
    simInsurance,
    simPriorityFcfa,
    simCodFcfa,
    liveCatalog,
  ]);

  const handleRunServerSimulation = async () => {
    setSimLoading(true);
    try {
      const dt = new Date(simNight ? '2026-12-11T23:00:00Z' : '2026-12-11T14:00:00Z');
      const res = await data.orders.computeQuote({
        vehicleCode: simVehicle,
        distanceMeters: Math.round(simDistanceKm * 1000),
        options: {
          extraStops: simExtraStops,
          waitingMinutes: simWaitingMin,
          handlingHelpers: simHandlingHelpers,
          priorityFeeFcfa: simPriorityFcfa,
          codAmountFcfa: simCodFcfa,
          rainMode: simRain,
          driverSubscriptionActive: simDriverSub,
          returnToSender: simReturn,
          declaredValueFcfa: simDeclaredValue,
          insuranceSelected: simInsurance,
        },
        at: dt,
      });
      setSimServerQuote(res);
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors du calcul serveur.',
      });
    } finally {
      setSimLoading(false);
    }
  };

  const updateVehicleField = <K extends keyof VehiclePricingConfig>(
    code: string,
    field: K,
    value: VehiclePricingConfig[K],
  ) => {
    setFeedback(null);
    setVehicles((prev) => prev.map((v) => (v.code === code ? { ...v, [field]: value } : v)));
  };

  const updateCommissionField = <K extends keyof CommissionRuleConfig>(
    code: string,
    field: K,
    value: CommissionRuleConfig[K],
  ) => {
    setFeedback(null);
    setCommissions((prev) => {
      const current = prev[code] ?? {
        vehicleCode: code,
        commissionType: 'percent' as const,
        value: 15,
        active: true,
      };
      const nextValue =
        field === 'value' &&
        (field === 'value' ? current.commissionType : value) === 'percent'
          ? Math.min(MAX_COMMISSION_PCT, Math.max(0, Number(value)))
          : value;
      return {
        ...prev,
        [code]: {
          ...current,
          [field]: nextValue,
          ...(field === 'commissionType' && value === 'percent'
            ? { value: Math.min(MAX_COMMISSION_PCT, current.value) }
            : {}),
        },
      };
    });
  };

  const updateSurchargeField = <K extends keyof SurchargeConfig>(
    code: string,
    field: K,
    value: SurchargeConfig[K],
  ) => {
    setFeedback(null);
    setSurcharges((prev) => prev.map((s) => (s.code === code ? { ...s, [field]: value } : s)));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      const sb = getUntypedSb(data);
      if (sb) {
        // 1) Véhicules
        const vehicleRows = vehicles.map((v, idx) => ({
          code: v.code,
          name: v.name,
          icon: v.icon,
          description: v.description,
          length_cm: Math.max(10, Math.round(v.lengthCm)),
          width_cm: Math.max(10, Math.round(v.widthCm)),
          height_cm: Math.max(10, Math.round(v.heightCm)),
          max_weight_kg: Math.max(1, Math.round(v.maxWeightKg)),
          base_price_fcfa: Math.max(0, Math.round(v.basePriceFcfa)),
          included_km: Math.max(0, Number(v.includedKm)),
          price_per_km_fcfa: Math.max(0, Math.round(v.pricePerKmFcfa)),
          min_price_fcfa: Math.max(0, Math.round(v.minPriceFcfa)),
          is_heavy: v.isHeavy,
          waiting_fee_per_5min_fcfa: Math.max(0, Math.round(v.waitingFeePer5MinFcfa)),
          cancel_fee_fcfa: Math.max(0, Math.round(v.cancelFeeFcfa)),
          daily_subscription_fcfa: Math.max(0, Math.round(v.dailySubscriptionFcfa)),
          return_fee_fcfa: Math.max(0, Math.round(v.returnFeeFcfa)),
          active: v.active,
          sort_order: idx + 1,
        }));
        const { error: vehErr } = await sb
          .from('vehicle_types')
          .upsert(vehicleRows, { onConflict: 'code' });
        if (vehErr) throw new Error(vehErr.message);

        // 2) Commissions (plafond 15 % strictement garanti)
        const commRows = vehicles.map((v) => {
          const rule = commissions[v.code] ?? {
            vehicleCode: v.code,
            commissionType: 'percent' as const,
            value: 15,
            active: true,
          };
          const safeVal =
            rule.commissionType === 'percent'
              ? Math.min(MAX_COMMISSION_PCT, Math.max(0, Number(rule.value)))
              : Math.max(0, Math.round(Number(rule.value)));
          return {
            vehicle_code: v.code,
            commission_type: rule.commissionType,
            value: safeVal,
            active: rule.active,
          };
        });
        const { error: commErr } = await sb
          .from('commission_rules')
          .upsert(commRows, { onConflict: 'vehicle_code' });
        if (commErr) throw new Error(commErr.message);

        // 3) Suppléments
        const surRows = surcharges.map((s) => ({
          code: s.code,
          label: s.label,
          recipient: s.recipient,
          amount_fcfa: Math.max(0, Math.round(s.amountFcfa)),
          percent_rate: Math.min(100, Math.max(0, Number(s.percentRate))),
          threshold_fcfa: Math.max(0, Math.round(s.thresholdFcfa)),
          heavy_only: s.heavyOnly,
          options_json: s.options,
          active: s.active,
        }));
        const { error: surErr } = await sb
          .from('surcharges')
          .upsert(surRows, { onConflict: 'code' });
        if (surErr) throw new Error(surErr.message);

        // 4) Paramètres globaux
        const settingRows = SETTING_META.map((item) => ({
          key: item.dbKey,
          value: settings[item.key],
          description: item.label,
        }));
        const { error: setErr } = await sb
          .from('pricing_settings')
          .upsert(settingRows, { onConflict: 'key' });
        if (setErr) throw new Error(setErr.message);

        // 5) Zones mode pluie
        const rainRows = rainZones.map((z) => ({
          commune: z.commune,
          active: z.active,
          bonus_fcfa: Math.max(0, Math.round(z.bonusFcfa)),
        }));
        const { error: rainErr } = await sb
          .from('rain_mode_zones')
          .upsert(rainRows, { onConflict: 'commune' });
        if (rainErr) throw new Error(rainErr.message);

        await loadAllFromDb();
      }
      setFeedback({
        kind: 'ok',
        text: 'Tarifs, suppléments, seuils et commissions enregistrés en base de données (journal d’audit mis à jour).',
      });
    } catch (err) {
      setFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Erreur lors de la sauvegarde.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddVehicle = async () => {
    const cleanCode = newVehicle.code
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_');
    if (!cleanCode || !newVehicle.name.trim()) {
      setFeedback({ kind: 'err', text: 'Code technique et nom du véhicule requis.' });
      return;
    }
    if (vehicles.some((v) => v.code === cleanCode)) {
      setFeedback({ kind: 'err', text: `Le code "${cleanCode}" existe déjà.` });
      return;
    }

    const entry: VehiclePricingConfig = {
      code: cleanCode,
      name: newVehicle.name.trim(),
      icon: 'fourgonnette',
      description: newVehicle.description.trim() || 'Livraison sur mesure',
      lengthCm: newVehicle.lengthCm,
      widthCm: newVehicle.widthCm,
      heightCm: newVehicle.heightCm,
      maxWeightKg: newVehicle.maxWeightKg,
      basePriceFcfa: newVehicle.basePriceFcfa,
      includedKm: newVehicle.includedKm,
      pricePerKmFcfa: newVehicle.pricePerKmFcfa,
      minPriceFcfa: newVehicle.minPriceFcfa,
      isHeavy: newVehicle.isHeavy,
      waitingFeePer5MinFcfa: newVehicle.waitingFeePer5MinFcfa,
      cancelFeeFcfa: newVehicle.cancelFeeFcfa,
      dailySubscriptionFcfa: newVehicle.dailySubscriptionFcfa,
      returnFeeFcfa: newVehicle.returnFeeFcfa,
      active: true,
      sortOrder: vehicles.length + 1,
    };
    const commEntry: CommissionRuleConfig = {
      vehicleCode: cleanCode,
      commissionType: 'percent',
      value: Math.min(MAX_COMMISSION_PCT, Math.max(0, newVehicle.commissionPct)),
      active: true,
    };

    const sb = getUntypedSb(data);
    if (sb) {
      const { error: vErr } = await sb.from('vehicle_types').insert({
        code: entry.code,
        name: entry.name,
        icon: entry.icon,
        description: entry.description,
        length_cm: entry.lengthCm,
        width_cm: entry.widthCm,
        height_cm: entry.heightCm,
        max_weight_kg: entry.maxWeightKg,
        base_price_fcfa: entry.basePriceFcfa,
        included_km: entry.includedKm,
        price_per_km_fcfa: entry.pricePerKmFcfa,
        min_price_fcfa: entry.minPriceFcfa,
        is_heavy: entry.isHeavy,
        waiting_fee_per_5min_fcfa: entry.waitingFeePer5MinFcfa,
        cancel_fee_fcfa: entry.cancelFeeFcfa,
        daily_subscription_fcfa: entry.dailySubscriptionFcfa,
        return_fee_fcfa: entry.returnFeeFcfa,
        active: true,
        sort_order: vehicles.length + 1,
      });
      if (vErr) {
        setFeedback({ kind: 'err', text: vErr.message });
        return;
      }
      const { error: cErr } = await sb.from('commission_rules').insert({
        vehicle_code: commEntry.vehicleCode,
        commission_type: commEntry.commissionType,
        value: commEntry.value,
        active: true,
      });
      if (cErr) {
        setFeedback({ kind: 'err', text: cErr.message });
        return;
      }
      await loadAllFromDb();
    } else {
      setVehicles((prev) => [...prev, entry]);
      setCommissions((prev) => ({ ...prev, [cleanCode]: commEntry }));
    }

    setShowAddVehicle(false);
    setNewVehicle({ ...newVehicle, code: '', name: '', description: '' });
    setFeedback({
      kind: 'ok',
      text: `Véhicule "${entry.name}" ajouté sans toucher au code.`,
    });
  };

  const handleCreatePromo = async () => {
    if (!newPromo.name.trim()) {
      setFeedback({ kind: 'err', text: 'Nom de la promotion requis.' });
      return;
    }
    const safeVal =
      newPromo.commissionType === 'percent'
        ? Math.min(MAX_COMMISSION_PCT, Math.max(0, Number(newPromo.value)))
        : Math.max(0, Math.round(Number(newPromo.value)));

    const startsIso = new Date(newPromo.startsAt).toISOString();
    const endsIso = new Date(newPromo.endsAt).toISOString();
    if (endsIso <= startsIso) {
      setFeedback({ kind: 'err', text: 'La date de fin doit être après la date de début.' });
      return;
    }

    const firstN = newPromo.firstNOrders.trim() ? Math.max(1, Number(newPromo.firstNOrders)) : null;

    const sb = getUntypedSb(data);
    if (sb) {
      const { error } = await sb.from('commission_promotions').insert({
        name: newPromo.name.trim(),
        vehicle_code: newPromo.vehicleCode || null,
        commission_type: newPromo.commissionType,
        value: safeVal,
        starts_at: startsIso,
        ends_at: endsIso,
        first_n_orders: firstN,
        active: true,
      });
      if (error) {
        setFeedback({ kind: 'err', text: error.message });
        return;
      }
      await loadAllFromDb();
    } else {
      setPromotions((prev) => [
        {
          id: `promo-${Date.now()}`,
          name: newPromo.name.trim(),
          vehicleCode: newPromo.vehicleCode || null,
          commissionType: newPromo.commissionType,
          value: safeVal,
          startsAt: startsIso,
          endsAt: endsIso,
          firstNOrders: firstN,
          active: true,
        },
        ...prev,
      ]);
    }
    setFeedback({ kind: 'ok', text: `Promotion "${newPromo.name.trim()}" créée.` });
  };

  const handleTogglePromo = async (promo: CommissionPromotionConfig) => {
    const sb = getUntypedSb(data);
    if (sb) {
      const { error } = await sb
        .from('commission_promotions')
        .update({ active: !promo.active })
        .eq('id', promo.id);
      if (error) {
        setFeedback({ kind: 'err', text: error.message });
        return;
      }
      await loadAllFromDb();
    } else {
      setPromotions((prev) =>
        prev.map((p) => (p.id === promo.id ? { ...p, active: !p.active } : p)),
      );
    }
  };

  const handleToggleRainZone = async (zone: RainModeZoneConfig) => {
    const nextActive = !zone.active;
    setRainZones((prev) =>
      prev.map((z) => (z.commune === zone.commune ? { ...z, active: nextActive } : z)),
    );
    const sb = getUntypedSb(data);
    if (sb) {
      const { error } = await sb
        .from('rain_mode_zones')
        .upsert(
          { commune: zone.commune, active: nextActive, bonus_fcfa: zone.bonusFcfa },
          { onConflict: 'commune' },
        );
      if (error) {
        setFeedback({ kind: 'err', text: error.message });
        return;
      }
      await loadAllFromDb();
    }
    setFeedback({
      kind: 'ok',
      text: `Mode pluie ${nextActive ? 'activé' : 'désactivé'} sur ${zone.commune} (+${formatFcfa(zone.bonusFcfa)} moto/tricycle).`,
    });
  };

  const displayQuote = simServerQuote ?? localSimQuote;
  const selectedSimVehicleObj = vehicles.find((v) => v.code === simVehicle);

  const TABS: Array<{ key: TabKey; label: string; icon: typeof Truck }> = [
    { key: 'vehicles', label: 'Véhicules & commissions', icon: Truck },
    { key: 'surcharges', label: 'Suppléments & seuils', icon: SlidersHorizontal },
    { key: 'rain', label: 'Mode pluie (zones)', icon: CloudRain },
    { key: 'promos', label: 'Promotions commission', icon: Sparkles },
    { key: 'simulator', label: 'Simulateur de prix', icon: Calculator },
    { key: 'history', label: 'Historique', icon: History },
  ];

  return (
    <AdminShell
      active="tarifs"
      title="Tarifs & commissions"
      breadcrumb="Super-admin · 100 % base de données (zéro montant en dur)"
      headerAction={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="md"
            leftIcon={<RotateCcw className="h-4 w-4" />}
            onClick={() => {
              const reset = cloneDefaultCatalog();
              setVehicles(reset.vehicles);
              setCommissions(reset.commissions);
              setSurcharges(reset.surcharges);
              setSettings(reset.settings);
              setFeedback(null);
            }}
          >
            Grille de départ
          </Button>
          <Button
            variant="dark"
            size="md"
            disabled={saving}
            leftIcon={<Save className="h-4 w-4" />}
            onClick={() => void handleSaveAll()}
          >
            {saving ? 'Enregistrement…' : 'Enregistrer tout'}
          </Button>
        </div>
      }
    >
      {feedback && (
        <div
          role="status"
          className={
            feedback.kind === 'ok'
              ? 'mb-4 flex items-center gap-2 rounded-2xl border border-status-success-fg/20 bg-status-success-bg px-4 py-3 text-sm font-bold text-status-success-fg'
              : 'mb-4 rounded-2xl border border-status-danger-fg/20 bg-status-danger-bg px-4 py-3 text-sm font-bold text-status-danger-fg'
          }
        >
          {feedback.kind === 'ok' && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Navigation par onglets */}
      <div className="mb-5 flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={
                active
                  ? 'inline-flex items-center gap-2 rounded-pill bg-ink-950 px-4 py-2.5 text-xs font-extrabold text-white shadow-card'
                  : 'inline-flex items-center gap-2 rounded-pill border border-surface-border bg-white px-4 py-2.5 text-xs font-bold text-ink-700 hover:border-brand-300 hover:text-brand-600'
              }
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* ONGLET 1 : VÉHICULES & COMMISSIONS (≤ 15 % OU FORFAIT FIXE)          */}
      {/* ==================================================================== */}
      {activeTab === 'vehicles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-ink-500">
              Plafond strict de commission : <strong>{MAX_COMMISSION_PCT} % maximum</strong> (jamais
              au-dessus). Arrondi client au multiple de{' '}
              <strong>{settings.roundingStepFcfa} FCFA</strong> supérieur.
            </p>
            <Button
              variant="primary"
              size="md"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setShowAddVehicle((v) => !v)}
            >
              {showAddVehicle ? 'Fermer le formulaire' : 'Ajouter un véhicule'}
            </Button>
          </div>

          {showAddVehicle && (
            <Card padding="lg" className="border-brand-200 bg-brand-50/30 space-y-4">
              <h2 className="text-base font-extrabold text-ink-950">
                Nouveau type de véhicule (sans toucher au code)
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Code technique (slug)
                  <input
                    type="text"
                    placeholder="ex. utilitaire_frigo"
                    value={newVehicle.code}
                    onChange={(e) => setNewVehicle({ ...newVehicle, code: e.target.value })}
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 font-mono text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Nom affiché
                  <input
                    type="text"
                    placeholder="ex. Utilitaire frigo"
                    value={newVehicle.name}
                    onChange={(e) => setNewVehicle({ ...newVehicle, name: e.target.value })}
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700 sm:col-span-2">
                  Usage / description
                  <input
                    type="text"
                    placeholder="ex. Produits frais, pharmaceutiques"
                    value={newVehicle.description}
                    onChange={(e) => setNewVehicle({ ...newVehicle, description: e.target.value })}
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Base (FCFA)
                  <input
                    type="number"
                    value={newVehicle.basePriceFcfa}
                    onChange={(e) =>
                      setNewVehicle({ ...newVehicle, basePriceFcfa: Number(e.target.value || 0) })
                    }
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 font-mono text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Km inclus
                  <input
                    type="number"
                    value={newVehicle.includedKm}
                    onChange={(e) =>
                      setNewVehicle({ ...newVehicle, includedKm: Number(e.target.value || 0) })
                    }
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 font-mono text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Prix / km (FCFA)
                  <input
                    type="number"
                    value={newVehicle.pricePerKmFcfa}
                    onChange={(e) =>
                      setNewVehicle({ ...newVehicle, pricePerKmFcfa: Number(e.target.value || 0) })
                    }
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 font-mono text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Commission (≤ 15 %)
                  <input
                    type="number"
                    max={MAX_COMMISSION_PCT}
                    min={0}
                    value={newVehicle.commissionPct}
                    onChange={(e) =>
                      setNewVehicle({
                        ...newVehicle,
                        commissionPct: Math.min(MAX_COMMISSION_PCT, Number(e.target.value || 0)),
                      })
                    }
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 font-mono text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Poids max (kg)
                  <input
                    type="number"
                    value={newVehicle.maxWeightKg}
                    onChange={(e) =>
                      setNewVehicle({ ...newVehicle, maxWeightKg: Number(e.target.value || 1) })
                    }
                    className="w-full rounded-xl border border-surface-border bg-white px-3 py-2 font-mono text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs font-bold text-ink-700">
                  Dimensions L × l × h (cm)
                  <div className="flex gap-1">
                    <input
                      type="number"
                      aria-label="Longueur cm"
                      value={newVehicle.lengthCm}
                      onChange={(e) =>
                        setNewVehicle({ ...newVehicle, lengthCm: Number(e.target.value || 10) })
                      }
                      className="w-full rounded-xl border border-surface-border bg-white px-2 py-2 font-mono text-xs"
                    />
                    <input
                      type="number"
                      aria-label="Largeur cm"
                      value={newVehicle.widthCm}
                      onChange={(e) =>
                        setNewVehicle({ ...newVehicle, widthCm: Number(e.target.value || 10) })
                      }
                      className="w-full rounded-xl border border-surface-border bg-white px-2 py-2 font-mono text-xs"
                    />
                    <input
                      type="number"
                      aria-label="Hauteur cm"
                      value={newVehicle.heightCm}
                      onChange={(e) =>
                        setNewVehicle({ ...newVehicle, heightCm: Number(e.target.value || 10) })
                      }
                      className="w-full rounded-xl border border-surface-border bg-white px-2 py-2 font-mono text-xs"
                    />
                  </div>
                </label>
                <label className="flex items-center gap-2 pt-5 text-xs font-bold text-ink-700">
                  <input
                    type="checkbox"
                    checked={newVehicle.isHeavy}
                    onChange={(e) =>
                      setNewVehicle({
                        ...newVehicle,
                        isHeavy: e.target.checked,
                        waitingFeePer5MinFcfa: e.target.checked ? 500 : 100,
                        cancelFeeFcfa: e.target.checked ? 1000 : 300,
                      })
                    }
                    className="h-4 w-4 accent-brand-500"
                  />
                  Véhicule lourd (manutention + attente 500 F)
                </label>
                <div className="flex items-end">
                  <Button variant="dark" size="md" onClick={() => void handleAddVehicle()}>
                    Créer ce véhicule
                  </Button>
                </div>
              </div>
            </Card>
          )}

          <Card padding="lg">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1060px] text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border text-xs font-semibold text-ink-500">
                    <th className="pb-3">Véhicule &amp; dimensions</th>
                    <th className="pb-3">Base (F)</th>
                    <th className="pb-3">Km inclus</th>
                    <th className="pb-3">Prix / km (F)</th>
                    <th className="pb-3">Min (F)</th>
                    <th className="pb-3">Commission (≤ 15 %)</th>
                    <th className="pb-3">Abo. jour · Retour</th>
                    <th className="pb-3">Attente /5m · Annul.</th>
                    <th className="pb-3">Poids max</th>
                    <th className="pb-3">État</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {vehicles.map((v) => {
                    const comm = commissions[v.code] ?? {
                      vehicleCode: v.code,
                      commissionType: 'percent' as const,
                      value: 15,
                      active: true,
                    };
                    return (
                      <tr key={v.code}>
                        <td className="py-4 pr-3">
                          <p className="font-extrabold text-ink-950">{v.name}</p>
                          <p className="text-xs text-ink-500">{v.description}</p>
                          <p className="mt-0.5 font-mono text-[11px] text-ink-400">
                            {v.lengthCm} × {v.widthCm} × {v.heightCm} cm ·{' '}
                            {v.isHeavy ? 'Lourd' : 'Léger'}
                          </p>
                        </td>
                        <td className="py-4 pr-2">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            aria-label={`Forfait ${v.name}`}
                            value={v.basePriceFcfa}
                            onChange={(e) =>
                              updateVehicleField(v.code, 'basePriceFcfa', Number(e.target.value || 0))
                            }
                            className="w-24 rounded-xl border border-surface-border bg-surface-muted px-2.5 py-1.5 font-mono text-xs font-bold text-ink-950"
                          />
                        </td>
                        <td className="py-4 pr-2">
                          <input
                            type="number"
                            min={0}
                            max={20}
                            step={0.5}
                            aria-label={`Km inclus ${v.name}`}
                            value={v.includedKm}
                            onChange={(e) =>
                              updateVehicleField(v.code, 'includedKm', Number(e.target.value || 0))
                            }
                            className="w-16 rounded-xl border border-surface-border bg-surface-muted px-2.5 py-1.5 font-mono text-xs font-bold text-ink-950"
                          />
                        </td>
                        <td className="py-4 pr-2">
                          <input
                            type="number"
                            min={0}
                            step={50}
                            aria-label={`Prix km ${v.name}`}
                            value={v.pricePerKmFcfa}
                            onChange={(e) =>
                              updateVehicleField(v.code, 'pricePerKmFcfa', Number(e.target.value || 0))
                            }
                            className="w-20 rounded-xl border border-surface-border bg-surface-muted px-2.5 py-1.5 font-mono text-xs font-semibold text-ink-950"
                          />
                        </td>
                        <td className="py-4 pr-2">
                          <input
                            type="number"
                            min={0}
                            step={500}
                            aria-label={`Minimum ${v.name}`}
                            value={v.minPriceFcfa}
                            onChange={(e) =>
                              updateVehicleField(v.code, 'minPriceFcfa', Number(e.target.value || 0))
                            }
                            className="w-24 rounded-xl border border-surface-border bg-surface-muted px-2.5 py-1.5 font-mono text-xs font-semibold text-ink-950"
                          />
                        </td>
                        <td className="py-4 pr-2">
                          <div className="flex items-center gap-1.5">
                            <select
                              aria-label={`Type commission ${v.name}`}
                              value={comm.commissionType}
                              onChange={(e) =>
                                updateCommissionField(
                                  v.code,
                                  'commissionType',
                                  e.target.value === 'fixed' ? 'fixed' : 'percent',
                                )
                              }
                              className="rounded-lg border border-surface-border bg-white px-2 py-1.5 text-xs font-bold text-ink-700"
                            >
                              <option value="percent">%</option>
                              <option value="fixed">Fixe F</option>
                            </select>
                            <input
                              type="number"
                              min={0}
                              max={comm.commissionType === 'percent' ? MAX_COMMISSION_PCT : 100000}
                              step={comm.commissionType === 'percent' ? 0.5 : 50}
                              aria-label={`Commission ${v.name}`}
                              value={comm.value}
                              onChange={(e) =>
                                updateCommissionField(v.code, 'value', Number(e.target.value || 0))
                              }
                              className="w-20 rounded-xl border border-surface-border bg-surface-muted px-2.5 py-1.5 font-mono text-xs font-bold text-ink-950"
                            />
                          </div>
                        </td>
                        <td className="py-4 pr-2">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              step={500}
                              aria-label={`Abonnement jour ${v.name}`}
                              value={v.dailySubscriptionFcfa}
                              onChange={(e) =>
                                updateVehicleField(
                                  v.code,
                                  'dailySubscriptionFcfa',
                                  Number(e.target.value || 0),
                                )
                              }
                              className="w-20 rounded-lg border border-surface-border bg-surface-muted px-2 py-1 font-mono text-xs"
                            />
                            <input
                              type="number"
                              min={0}
                              step={100}
                              aria-label={`Frais retour ${v.name}`}
                              value={v.returnFeeFcfa}
                              onChange={(e) =>
                                updateVehicleField(
                                  v.code,
                                  'returnFeeFcfa',
                                  Number(e.target.value || 0),
                                )
                              }
                              className="w-20 rounded-lg border border-surface-border bg-surface-muted px-2 py-1 font-mono text-xs"
                            />
                          </div>
                        </td>
                        <td className="py-4 pr-2">
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              step={50}
                              aria-label={`Attente 5min ${v.name}`}
                              value={v.waitingFeePer5MinFcfa}
                              onChange={(e) =>
                                updateVehicleField(
                                  v.code,
                                  'waitingFeePer5MinFcfa',
                                  Number(e.target.value || 0),
                                )
                              }
                              className="w-16 rounded-lg border border-surface-border bg-surface-muted px-2 py-1 font-mono text-xs"
                            />
                            <input
                              type="number"
                              min={0}
                              step={100}
                              aria-label={`Frais annulation ${v.name}`}
                              value={v.cancelFeeFcfa}
                              onChange={(e) =>
                                updateVehicleField(
                                  v.code,
                                  'cancelFeeFcfa',
                                  Number(e.target.value || 0),
                                )
                              }
                              className="w-20 rounded-lg border border-surface-border bg-surface-muted px-2 py-1 font-mono text-xs"
                            />
                          </div>
                        </td>
                        <td className="py-4 pr-2">
                          <input
                            type="number"
                            min={1}
                            aria-label={`Poids max ${v.name}`}
                            value={v.maxWeightKg}
                            onChange={(e) =>
                              updateVehicleField(v.code, 'maxWeightKg', Number(e.target.value || 1))
                            }
                            className="w-20 rounded-xl border border-surface-border bg-surface-muted px-2 py-1.5 font-mono text-xs"
                          />
                        </td>
                        <td className="py-4">
                          <button
                            type="button"
                            onClick={() => updateVehicleField(v.code, 'active', !v.active)}
                          >
                            <StatusBadge
                              label={v.active ? 'Actif' : 'Inactif'}
                              tone={v.active ? 'success' : 'info'}
                            />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ONGLET 2 : SUPPLÉMENTS & PARAMÈTRES GLOBAUX                          */}
      {/* ==================================================================== */}
      {activeTab === 'surcharges' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card padding="lg" className="space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-ink-950">Suppléments configurables</h2>
              <p className="text-xs text-ink-500">
                Arrêts, attente, manutention, nuit, priorité (100 % livreur), COD &amp; frais de
                service (100 % plateforme).
              </p>
            </div>
            <div className="space-y-3">
              {surcharges.map((s) => (
                <div
                  key={s.code}
                  className="rounded-2xl border border-surface-border bg-surface-subtle p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-extrabold text-ink-950">{s.label}</p>
                      <p className="text-[11px] font-semibold text-ink-500">
                        {RECIPIENT_LABELS[s.recipient]}
                        {s.heavyOnly ? ' · Véhicules lourds uniquement' : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => updateSurchargeField(s.code, 'active', !s.active)}
                    >
                      <StatusBadge
                        label={s.active ? 'Actif' : 'Désactivé'}
                        tone={s.active ? 'success' : 'info'}
                      />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <label className="text-[11px] font-bold text-ink-600">
                      Forfait (FCFA)
                      <input
                        type="number"
                        min={0}
                        step={50}
                        value={s.amountFcfa}
                        onChange={(e) =>
                          updateSurchargeField(s.code, 'amountFcfa', Number(e.target.value || 0))
                        }
                        className="mt-1 w-full rounded-xl border border-surface-border bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-ink-600">
                      Taux (%)
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={s.percentRate}
                        onChange={(e) =>
                          updateSurchargeField(s.code, 'percentRate', Number(e.target.value || 0))
                        }
                        className="mt-1 w-full rounded-xl border border-surface-border bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                      />
                    </label>
                    <label className="text-[11px] font-bold text-ink-600">
                      Seuil (FCFA)
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={s.thresholdFcfa}
                        onChange={(e) =>
                          updateSurchargeField(s.code, 'thresholdFcfa', Number(e.target.value || 0))
                        }
                        className="mt-1 w-full rounded-xl border border-surface-border bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card padding="lg" className="space-y-4">
            <div>
              <h2 className="text-base font-extrabold text-ink-950">
                Seuils, arrondis &amp; règles portefeuille
              </h2>
              <p className="text-xs text-ink-500">
                Toute modification s’applique immédiatement aux prochains devis côté serveur.
              </p>
            </div>
            <div className="divide-y divide-surface-border">
              {SETTING_META.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 py-3">
                  <span className="text-xs font-bold text-ink-800">{item.label}</span>
                  {item.type === 'boolean' ? (
                    <input
                      type="checkbox"
                      aria-label={item.label}
                      checked={Boolean(settings[item.key])}
                      onChange={(e) =>
                        setSettings((prev) => ({ ...prev, [item.key]: e.target.checked }))
                      }
                      className="h-5 w-5 accent-brand-500"
                    />
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step={item.step ?? 1}
                        aria-label={item.label}
                        value={Number(settings[item.key])}
                        onChange={(e) =>
                          setSettings((prev) => ({
                            ...prev,
                            [item.key]: Number(e.target.value || 0),
                          }))
                        }
                        className="w-24 rounded-xl border border-surface-border bg-surface-muted px-2.5 py-1.5 text-right font-mono text-xs font-bold text-ink-950"
                      />
                      {item.unit && (
                        <span className="w-10 text-[11px] font-semibold text-ink-500">
                          {item.unit}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ONGLET 2 bis : MODE PLUIE PAR ZONE (21 COMMUNES DU GRAND ABIDJAN)    */}
      {/* ==================================================================== */}
      {activeTab === 'rain' && (
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-ink-950">
                Mode pluie par zone (Grand Abidjan)
              </h2>
              <p className="text-xs text-ink-500">
                Activez le bonus pluie (+200 F par défaut, moto et tricycle uniquement, 100 %
                livreur) sur les communes touchées. Affiché immédiatement aux clients avant
                validation.
              </p>
            </div>
            <StatusBadge
              label={`${rainZones.filter((z) => z.active).length} zone(s) en pluie`}
              tone={rainZones.some((z) => z.active) ? 'warning' : 'info'}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rainZones.map((zone) => (
              <div
                key={zone.commune}
                className={
                  zone.active
                    ? 'flex items-center justify-between gap-3 rounded-2xl border-2 border-blue-400 bg-blue-50/70 p-3.5'
                    : 'flex items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface-subtle p-3.5'
                }
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-ink-950">{zone.commune}</p>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-ink-500">Bonus :</span>
                    <input
                      type="number"
                      min={0}
                      step={50}
                      aria-label={`Bonus pluie ${zone.commune}`}
                      value={zone.bonusFcfa}
                      onChange={(e) => {
                        const val = Math.max(0, Number(e.target.value || 0));
                        setRainZones((prev) =>
                          prev.map((z) => (z.commune === zone.commune ? { ...z, bonusFcfa: val } : z)),
                        );
                      }}
                      className="w-20 rounded-lg border border-surface-border bg-white px-2 py-0.5 font-mono text-xs font-bold"
                    />
                    <span className="font-mono text-[11px] text-ink-500">F</span>
                  </div>
                </div>
                <button type="button" onClick={() => void handleToggleRainZone(zone)}>
                  <StatusBadge
                    label={zone.active ? 'Pluie active' : 'Normal'}
                    tone={zone.active ? 'warning' : 'info'}
                  />
                </button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ==================================================================== */}
      {/* ONGLET 3 : PROMOTIONS DE COMMISSION (MODE LANCEMENT / 0 %)           */}
      {/* ==================================================================== */}
      {activeTab === 'promos' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
          <Card padding="lg" className="h-fit space-y-4">
            <div className="flex items-center gap-2">
              <Percent className="h-5 w-5 text-brand-500" />
              <h2 className="text-base font-extrabold text-ink-950">
                Créer une promotion commission
              </h2>
            </div>
            <div className="space-y-3">
              <label className="block space-y-1 text-xs font-bold text-ink-700">
                Nom de la campagne
                <input
                  type="text"
                  value={newPromo.name}
                  onChange={(e) => setNewPromo({ ...newPromo, name: e.target.value })}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 text-xs font-semibold"
                />
              </label>
              <label className="block space-y-1 text-xs font-bold text-ink-700">
                Véhicule ciblé
                <select
                  value={newPromo.vehicleCode}
                  onChange={(e) => setNewPromo({ ...newPromo, vehicleCode: e.target.value })}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 text-xs font-semibold"
                >
                  <option value="">Tous les véhicules (global)</option>
                  {vehicles.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs font-bold text-ink-700">
                  Mode
                  <select
                    value={newPromo.commissionType}
                    onChange={(e) =>
                      setNewPromo({
                        ...newPromo,
                        commissionType: e.target.value === 'fixed' ? 'fixed' : 'percent',
                      })
                    }
                    className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 text-xs font-semibold"
                  >
                    <option value="percent">Pourcentage (0–15 %)</option>
                    <option value="fixed">Forfait fixe (FCFA)</option>
                  </select>
                </label>
                <label className="block space-y-1 text-xs font-bold text-ink-700">
                  Valeur promo
                  <input
                    type="number"
                    min={0}
                    max={newPromo.commissionType === 'percent' ? MAX_COMMISSION_PCT : 10000}
                    value={newPromo.value}
                    onChange={(e) =>
                      setNewPromo({ ...newPromo, value: Number(e.target.value || 0) })
                    }
                    className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-xs font-bold"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="block space-y-1 text-xs font-bold text-ink-700">
                  Date début
                  <input
                    type="datetime-local"
                    value={newPromo.startsAt}
                    onChange={(e) => setNewPromo({ ...newPromo, startsAt: e.target.value })}
                    className="w-full rounded-xl border border-surface-border bg-surface-muted px-2.5 py-2 text-xs"
                  />
                </label>
                <label className="block space-y-1 text-xs font-bold text-ink-700">
                  Date fin
                  <input
                    type="datetime-local"
                    value={newPromo.endsAt}
                    onChange={(e) => setNewPromo({ ...newPromo, endsAt: e.target.value })}
                    className="w-full rounded-xl border border-surface-border bg-surface-muted px-2.5 py-2 text-xs"
                  />
                </label>
              </div>
              <label className="block space-y-1 text-xs font-bold text-ink-700">
                N premières courses d&apos;un nouveau livreur (optionnel)
                <input
                  type="number"
                  min={1}
                  placeholder="Laisser vide pour tous les livreurs"
                  value={newPromo.firstNOrders}
                  onChange={(e) => setNewPromo({ ...newPromo, firstNOrders: e.target.value })}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-xs"
                />
              </label>
              <Button variant="primary" size="md" onClick={() => void handleCreatePromo()}>
                Activer cette promotion
              </Button>
            </div>
          </Card>

          <Card padding="lg" className="space-y-3">
            <h2 className="text-base font-extrabold text-ink-950">
              Promotions configurées ({promotions.length})
            </h2>
            {promotions.length === 0 ? (
              <p className="py-6 text-sm text-ink-500">
                Aucune promotion active pour l&apos;instant. Créez une période de lancement (ex. 0 %
                pendant 30 jours ou 5 % sur les 20 premières courses d&apos;un nouveau livreur).
              </p>
            ) : (
              <div className="space-y-2.5">
                {promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface-subtle p-4"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-ink-950">{promo.name}</p>
                      <p className="mt-0.5 text-xs text-ink-600">
                        {promo.vehicleCode ? `Véhicule : ${promo.vehicleCode}` : 'Tous véhicules'} ·{' '}
                        {promo.commissionType === 'percent'
                          ? `${promo.value} %`
                          : formatFcfa(promo.value)}
                        {promo.firstNOrders
                          ? ` · ${promo.firstNOrders} premières courses nouveau livreur`
                          : ''}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-500">
                        Du {new Date(promo.startsAt).toLocaleDateString('fr-CI')} au{' '}
                        {new Date(promo.endsAt).toLocaleDateString('fr-CI')}
                      </p>
                    </div>
                    <button type="button" onClick={() => void handleTogglePromo(promo)}>
                      <StatusBadge
                        label={promo.active ? 'Active' : 'En pause'}
                        tone={promo.active ? 'success' : 'info'}
                      />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ONGLET 4 : SIMULATEUR DE PRIX SERVEUR (computeQuote)                 */}
      {/* ==================================================================== */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[440px_1fr]">
          <Card padding="lg" className="space-y-4">
            <h2 className="text-base font-extrabold text-ink-950">Paramètres de simulation</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="col-span-2 space-y-1 text-xs font-bold text-ink-700">
                Véhicule
                <select
                  aria-label="Véhicule simulateur"
                  value={simVehicle}
                  onChange={(e) => {
                    setSimVehicle(e.target.value);
                    setSimServerQuote(null);
                  }}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 text-sm font-bold"
                >
                  {vehicles.map((v) => (
                    <option key={v.code} value={v.code}>
                      {v.name} (base {formatFcfa(v.basePriceFcfa)})
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold text-ink-700">
                Distance route (km)
                <input
                  type="number"
                  min={0.5}
                  max={200}
                  step={0.1}
                  aria-label="Distance km simulateur"
                  value={simDistanceKm}
                  onChange={(e) => {
                    setSimDistanceKm(Number(e.target.value || 0));
                    setSimServerQuote(null);
                  }}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-sm font-bold"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-ink-700">
                Arrêts supplémentaires
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={simExtraStops}
                  onChange={(e) => {
                    setSimExtraStops(Number(e.target.value || 0));
                    setSimServerQuote(null);
                  }}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-sm font-bold"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-ink-700">
                Attente totale (min)
                <input
                  type="number"
                  min={0}
                  max={180}
                  step={5}
                  value={simWaitingMin}
                  onChange={(e) => {
                    setSimWaitingMin(Number(e.target.value || 0));
                    setSimServerQuote(null);
                  }}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-sm font-bold"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-ink-700">
                Aides manutention {selectedSimVehicleObj?.isHeavy ? '(lourd)' : '(lourd seul.)'}
                <input
                  type="number"
                  min={0}
                  max={4}
                  disabled={!selectedSimVehicleObj?.isHeavy}
                  value={selectedSimVehicleObj?.isHeavy ? simHandlingHelpers : 0}
                  onChange={(e) => {
                    setSimHandlingHelpers(Number(e.target.value || 0));
                    setSimServerQuote(null);
                  }}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-sm font-bold disabled:opacity-50"
                />
              </label>
              <label className="space-y-1 text-xs font-bold text-ink-700">
                Frais de priorité (FCFA)
                <select
                  value={simPriorityFcfa}
                  onChange={(e) => {
                    setSimPriorityFcfa(Number(e.target.value || 0));
                    setSimServerQuote(null);
                  }}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-sm font-bold"
                >
                  {PRIORITY_FEE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt === 0 ? 'Aucun (0 F)' : `+${formatFcfa(opt)}`}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold text-ink-700">
                Encaissement vendeur COD (FCFA)
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={simCodFcfa}
                  onChange={(e) => {
                    setSimCodFcfa(Number(e.target.value || 0));
                    setSimServerQuote(null);
                  }}
                  className="w-full rounded-xl border border-surface-border bg-surface-muted px-3 py-2 font-mono text-sm font-bold"
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2.5">
                <span className="text-xs font-bold text-ink-800">
                  Simuler course de nuit (23 h · +{settings.nightSurchargePct} %)
                </span>
                <input
                  type="checkbox"
                  checked={simNight}
                  onChange={(e) => {
                    setSimNight(e.target.checked);
                    setSimServerQuote(null);
                  }}
                  className="h-4 w-4 accent-brand-500"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2.5">
                <span className="text-xs font-bold text-ink-800">
                  Mode pluie actif (+{settings.rainBonusDefaultFcfa} F moto/tricycle · 100 % livreur)
                </span>
                <input
                  type="checkbox"
                  checked={simRain}
                  onChange={(e) => {
                    setSimRain(e.target.checked);
                    setSimServerQuote(null);
                  }}
                  className="h-4 w-4 accent-brand-500"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2.5">
                <span className="text-xs font-bold text-ink-800">
                  Livreur en abonnement journalier (0 % commission)
                </span>
                <input
                  type="checkbox"
                  checked={simDriverSub}
                  onChange={(e) => {
                    setSimDriverSub(e.target.checked);
                    setSimServerQuote(null);
                  }}
                  className="h-4 w-4 accent-brand-500"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-surface-border bg-surface-subtle px-3.5 py-2.5">
                <span className="text-xs font-bold text-ink-800">
                  Inclure frais de retour expéditeur (après 2 tentatives)
                </span>
                <input
                  type="checkbox"
                  checked={simReturn}
                  onChange={(e) => {
                    setSimReturn(e.target.checked);
                    setSimServerQuote(null);
                  }}
                  className="h-4 w-4 accent-brand-500"
                />
              </label>

              <div className="grid grid-cols-2 gap-2 rounded-xl border border-surface-border bg-surface-subtle p-3">
                <label className="space-y-1 text-[11px] font-bold text-ink-700">
                  Valeur déclarée colis (FCFA)
                  <input
                    type="number"
                    min={0}
                    step={5000}
                    value={simDeclaredValue}
                    onChange={(e) => {
                      const val = Math.max(0, Number(e.target.value || 0));
                      setSimDeclaredValue(val);
                      if (val >= settings.insuranceMandatoryThresholdFcfa) setSimInsurance(true);
                      setSimServerQuote(null);
                    }}
                    className="w-full rounded-lg border border-surface-border bg-white px-2.5 py-1.5 font-mono text-xs font-bold"
                  />
                </label>
                <label className="flex cursor-pointer items-center gap-2 pt-4 text-xs font-bold text-ink-800">
                  <input
                    type="checkbox"
                    checked={simInsurance || simDeclaredValue >= settings.insuranceMandatoryThresholdFcfa}
                    onChange={(e) => {
                      setSimInsurance(e.target.checked);
                      setSimServerQuote(null);
                    }}
                    className="h-4 w-4 accent-brand-500"
                  />
                  Assurance colis (1 %)
                </label>
              </div>
            </div>

            <Button
              variant="dark"
              size="md"
              disabled={simLoading}
              leftIcon={<Calculator className="h-4 w-4" />}
              onClick={() => void handleRunServerSimulation()}
            >
              {simLoading ? 'Calcul serveur…' : 'Vérifier via computeQuote() serveur'}
            </Button>
          </Card>

          <Card variant="elevated" padding="lg" className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-ink-950">Résultat du devis complet</h2>
                <p className="text-xs text-ink-500">
                  {simServerQuote
                    ? 'Vérifié directement par la fonction serveur PostgreSQL compute_quote()'
                    : 'Aperçu instantané sur la grille en cours d’édition'}
                </p>
              </div>
              <StatusBadge
                label={simServerQuote ? 'Serveur SQL' : 'Temps réel'}
                tone={simServerQuote ? 'success' : 'info'}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl bg-ink-950 p-3.5 text-white">
                <p className="text-[11px] font-semibold text-white/70">Prix client</p>
                <PriceTag amountFcfa={displayQuote.totalFcfa} size="lg" className="mt-1 text-white" />
              </div>
              <div className="rounded-2xl bg-status-success-bg p-3.5">
                <p className="text-[11px] font-semibold text-status-success-fg">Gain net livreur</p>
                <PriceTag
                  amountFcfa={displayQuote.driverEarningFcfa}
                  size="lg"
                  className="mt-1 text-status-success-fg"
                />
              </div>
              <div className="rounded-2xl bg-brand-50 p-3.5">
                <p className="text-[11px] font-semibold text-brand-700">
                  Commission ({displayQuote.commissionPct} %)
                </p>
                <PriceTag
                  amountFcfa={displayQuote.commissionFcfa}
                  size="lg"
                  className="mt-1 text-brand-700"
                />
              </div>
              <div className="rounded-2xl bg-surface-muted p-3.5">
                <p className="text-[11px] font-semibold text-ink-600">Revenu plateforme</p>
                <PriceTag amountFcfa={displayQuote.platformRevenueFcfa} size="lg" className="mt-1" />
              </div>
            </div>

            <div className="divide-y divide-surface-border text-sm">
              <div className="flex justify-between py-2">
                <span className="text-ink-500">
                  Prix de la course ({displayQuote.billedKm} km · {displayQuote.standardExtraKm} km std +{' '}
                  {displayQuote.longDistanceKm} km longue dist.)
                </span>
                <span className="font-mono font-bold">{formatFcfa(displayQuote.coursePriceFcfa)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Arrêts supplémentaires</span>
                <span className="font-mono font-semibold">
                  {formatFcfa(displayQuote.extraStopsFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Attente facturable</span>
                <span className="font-mono font-semibold">{formatFcfa(displayQuote.waitingFcfa)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Manutention (aide au chargement)</span>
                <span className="font-mono font-semibold">
                  {formatFcfa(displayQuote.handlingFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Majoration nuit (22 h – 6 h)</span>
                <span className="font-mono font-semibold">
                  {formatFcfa(displayQuote.nightSurchargeFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2 text-status-success-fg">
                <span>Frais de priorité (100 % livreur · hors commission)</span>
                <span className="font-mono font-bold">
                  {formatFcfa(displayQuote.priorityFeeFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2 text-blue-700">
                <span>Bonus pluie (100 % livreur · hors commission)</span>
                <span className="font-mono font-bold">
                  {formatFcfa(displayQuote.rainBonusFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">
                  Assurance colis (100 % plateforme
                  {displayQuote.mustReturnSameDay ? ' · retour < 20 h obligatoire' : ''})
                </span>
                <span className="font-mono font-semibold">
                  {formatFcfa(displayQuote.insuranceFeeFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Frais de retour expéditeur (commission appliquée)</span>
                <span className="font-mono font-semibold">
                  {formatFcfa(displayQuote.returnFeeFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Frais d&apos;encaissement COD (100 % plateforme)</span>
                <span className="font-mono font-semibold">{formatFcfa(displayQuote.codFeeFcfa)}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Frais de service client (100 % plateforme)</span>
                <span className="font-mono font-semibold">
                  {formatFcfa(displayQuote.clientServiceFeeFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-ink-500">Arrondi au multiple de 50 F supérieur</span>
                <span className="font-mono font-semibold">
                  +{formatFcfa(displayQuote.roundingAdjustmentFcfa)}
                </span>
              </div>
              <div className="flex justify-between py-2 text-xs text-ink-500">
                <span>Montant soumis à commission</span>
                <span className="font-mono font-semibold">
                  {formatFcfa(displayQuote.commissionableFcfa)}
                </span>
              </div>
              {displayQuote.commissionPromotionName && (
                <div className="flex justify-between py-2 text-xs font-bold text-brand-600">
                  <span>Promotion appliquée</span>
                  <span>{displayQuote.commissionPromotionName}</span>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* ==================================================================== */}
      {/* ONGLET 5 : HISTORIQUE DES CHANGEMENTS TARIFAIRES                     */}
      {/* ==================================================================== */}
      {activeTab === 'history' && (
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-extrabold text-ink-950">
                Journal d&apos;audit des tarifs (`pricing_change_log`)
              </h2>
              <p className="text-xs text-ink-500">
                Chaque création ou modification de véhicule, supplément, seuil ou promotion est
                tracée automatiquement en base.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => void loadAllFromDb()}>
              Actualiser
            </Button>
          </div>

          {changeLog.length === 0 ? (
            <p className="py-6 text-sm text-ink-500">
              Aucune modification tarifaire enregistrée pour le moment.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead>
                  <tr className="border-b border-surface-border text-ink-500">
                    <th className="pb-2.5">Date</th>
                    <th className="pb-2.5">Table</th>
                    <th className="pb-2.5">Clé</th>
                    <th className="pb-2.5">Action</th>
                    <th className="pb-2.5">Auteur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-border">
                  {changeLog.map((entry) => (
                    <tr key={entry.id}>
                      <td className="py-2.5 pr-3 font-mono text-ink-600">
                        {new Date(entry.createdAt).toLocaleString('fr-CI', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </td>
                      <td className="py-2.5 pr-3 font-mono font-bold text-ink-950">
                        {entry.tableName}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-brand-700">{entry.recordKey}</td>
                      <td className="py-2.5 pr-3">
                        <StatusBadge
                          label={entry.action}
                          tone={
                            entry.action === 'DELETE'
                              ? 'danger'
                              : entry.action === 'INSERT'
                                ? 'success'
                                : 'info'
                          }
                          showDot={false}
                        />
                      </td>
                      <td className="py-2.5 font-mono text-ink-500">
                        {entry.changedBy ? entry.changedBy.slice(0, 8) : 'Système / seed'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </AdminShell>
  );
}
