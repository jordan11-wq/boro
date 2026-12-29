import { assertFcfaInteger, formatFcfa } from './money';
import type { VehicleType } from './vehicles';

/**
 * Moteur unique de calcul des tarifs, suppléments et commissions FastLivrô (FCFA entier).
 * En parité exacte avec la fonction SQL `public.compute_quote` (migration 0021).
 *
 * IMPORTANT : les valeurs ci-dessous sont uniquement des valeurs de départ (seed / repli tests).
 * En production, toute la grille est lue en base (`vehicle_types`, `pricing_settings`,
 * `surcharges`, `commission_rules`, `commission_promotions`) et calculée côté serveur.
 */
export type FixedPriceVehicleType = VehicleType;

export type CommissionType = 'percent' | 'fixed';

export interface VehiclePricingConfig {
  code: string;
  name: string;
  icon: string;
  description: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  maxWeightKg: number;
  basePriceFcfa: number;
  includedKm: number;
  pricePerKmFcfa: number;
  minPriceFcfa: number;
  isHeavy: boolean;
  waitingFeePer5MinFcfa: number;
  cancelFeeFcfa: number;
  dailySubscriptionFcfa: number;
  returnFeeFcfa: number;
  active: boolean;
  sortOrder: number;
}

export interface RainModeZoneConfig {
  commune: string;
  active: boolean;
  bonusFcfa: number;
}

export interface PricingSettingsConfig {
  roundingStepFcfa: number;
  longDistanceThresholdKm: number;
  longDistanceDiscountPct: number;
  nightStartHour: number;
  nightEndHour: number;
  nightSurchargePct: number;
  waitingFreeMinutes: number;
  waitingStepMinutes: number;
  minWalletBalanceFcfa: number;
  minPayoutFcfa: number;
  codPayoutDelayDays: number;
  absorbMomoFees: boolean;
  momoFeePct: number;
  maxDriverCancelsBeforeSuspend: number;
  dailySubscriptionEnabled: boolean;
  insuranceMandatoryThresholdFcfa: number;
  insuranceRatePct: number;
  insuranceMinFcfa: number;
  valueParcelReturnCutoffHour: number;
  rainBonusDefaultFcfa: number;
  minDeliveryAttemptsBeforeReturn: number;
}

export interface SurchargeConfig {
  code: string;
  label: string;
  recipient: 'driver_commissionable' | 'driver_100pct' | 'platform_100pct';
  amountFcfa: number;
  percentRate: number;
  thresholdFcfa: number;
  heavyOnly: boolean;
  options: readonly number[];
  active: boolean;
}

export interface CommissionRuleConfig {
  vehicleCode: string;
  commissionType: CommissionType;
  /** Pourcentage (0..15 max) ou forfait fixe FCFA selon commissionType. */
  value: number;
  active: boolean;
}

export interface CommissionPromotionConfig {
  id: string;
  name: string;
  vehicleCode: string | null;
  commissionType: CommissionType;
  value: number;
  startsAt: string;
  endsAt: string;
  firstNOrders: number | null;
  active: boolean;
}

export interface PricingCatalogConfig {
  vehicles: Record<string, VehiclePricingConfig>;
  settings: PricingSettingsConfig;
  surcharges: Record<string, SurchargeConfig>;
  commissions: Record<string, CommissionRuleConfig>;
  promotions: readonly CommissionPromotionConfig[];
  rainZones?: readonly RainModeZoneConfig[];
}

/** Compatibilité ascendante avec les anciens écrans utilisant `PricingRule`. */
export interface PricingRule {
  vehicleType: FixedPriceVehicleType;
  baseFcfa: number;
  includedKm: number;
  perKmFcfa: number;
  minPriceFcfa: number;
  roundingStepFcfa: number;
  extraStopFcfa: number;
  commissionPct: number;
  nightMultiplier: number;
  nightStartHour: number;
  nightEndHour: number;
  codFeeFcfa: number;
  active: boolean;
}

export const MAX_COMMISSION_PCT = 15;
export const LOADING_HELP_FCFA = 2000;
export const ROUND_TRIP_SURCHARGE_PCT = 60;
export const DEFAULT_COD_FEE_FCFA = 200;
export const PRIORITY_FEE_OPTIONS = [0, 500, 1000, 2000] as const;
export const DRIVER_BOOST_OPTIONS = PRIORITY_FEE_OPTIONS;

export const DEFAULT_PRICING_SETTINGS: PricingSettingsConfig = {
  roundingStepFcfa: 50,
  longDistanceThresholdKm: 20,
  longDistanceDiscountPct: 20,
  nightStartHour: 22,
  nightEndHour: 6,
  nightSurchargePct: 20,
  waitingFreeMinutes: 10,
  waitingStepMinutes: 5,
  minWalletBalanceFcfa: -2000,
  minPayoutFcfa: 1000,
  codPayoutDelayDays: 1,
  absorbMomoFees: true,
  momoFeePct: 1.5,
  maxDriverCancelsBeforeSuspend: 3,
  dailySubscriptionEnabled: true,
  insuranceMandatoryThresholdFcfa: 100000,
  insuranceRatePct: 1,
  insuranceMinFcfa: 200,
  valueParcelReturnCutoffHour: 20,
  rainBonusDefaultFcfa: 200,
  minDeliveryAttemptsBeforeReturn: 2,
};

export const DEFAULT_VEHICLE_TYPES: Record<VehicleType, VehiclePricingConfig> = {
  moto: {
    code: 'moto',
    name: 'Moto',
    icon: 'moto',
    description: 'Petits colis, documents',
    lengthCm: 50,
    widthCm: 40,
    heightCm: 40,
    maxWeightKg: 20,
    basePriceFcfa: 1000,
    includedKm: 5,
    pricePerKmFcfa: 50,
    minPriceFcfa: 1000,
    isHeavy: false,
    waitingFeePer5MinFcfa: 100,
    cancelFeeFcfa: 300,
    dailySubscriptionFcfa: 1000,
    returnFeeFcfa: 500,
    active: true,
    sortOrder: 1,
  },
  tricycle: {
    code: 'tricycle',
    name: 'Tricycle cargo',
    icon: 'tricycle',
    description: 'Cartons, marchandises',
    lengthCm: 150,
    widthCm: 110,
    heightCm: 100,
    maxWeightKg: 300,
    basePriceFcfa: 2000,
    includedKm: 5,
    pricePerKmFcfa: 100,
    minPriceFcfa: 2000,
    isHeavy: false,
    waitingFeePer5MinFcfa: 100,
    cancelFeeFcfa: 300,
    dailySubscriptionFcfa: 1500,
    returnFeeFcfa: 500,
    active: true,
    sortOrder: 2,
  },
  voiture: {
    code: 'voiture',
    name: 'Voiture',
    icon: 'voiture',
    description: 'Colis moyens, fragiles',
    lengthCm: 100,
    widthCm: 80,
    heightCm: 70,
    maxWeightKg: 100,
    basePriceFcfa: 2000,
    includedKm: 5,
    pricePerKmFcfa: 100,
    minPriceFcfa: 2000,
    isHeavy: false,
    waitingFeePer5MinFcfa: 100,
    cancelFeeFcfa: 300,
    dailySubscriptionFcfa: 1500,
    returnFeeFcfa: 500,
    active: true,
    sortOrder: 3,
  },
  bachee: {
    code: 'bachee',
    name: 'Bâchée',
    icon: 'bachee',
    description: 'Meubles, électroménager',
    lengthCm: 250,
    widthCm: 160,
    heightCm: 150,
    maxWeightKg: 1500,
    basePriceFcfa: 5000,
    includedKm: 5,
    pricePerKmFcfa: 200,
    minPriceFcfa: 5000,
    isHeavy: true,
    waitingFeePer5MinFcfa: 500,
    cancelFeeFcfa: 1000,
    dailySubscriptionFcfa: 3000,
    returnFeeFcfa: 2000,
    active: true,
    sortOrder: 4,
  },
  fourgonnette: {
    code: 'fourgonnette',
    name: 'Fourgonnette',
    icon: 'fourgonnette',
    description: 'Gros volumes protégés',
    lengthCm: 300,
    widthCm: 175,
    heightCm: 180,
    maxWeightKg: 2000,
    basePriceFcfa: 7000,
    includedKm: 5,
    pricePerKmFcfa: 250,
    minPriceFcfa: 7000,
    isHeavy: true,
    waitingFeePer5MinFcfa: 500,
    cancelFeeFcfa: 1000,
    dailySubscriptionFcfa: 3000,
    returnFeeFcfa: 2000,
    active: true,
    sortOrder: 5,
  },
  camion: {
    code: 'camion',
    name: 'Camion',
    icon: 'camion',
    description: 'Déménagement, gros volumes',
    lengthCm: 500,
    widthCm: 220,
    heightCm: 220,
    maxWeightKg: 10000,
    basePriceFcfa: 15000,
    includedKm: 5,
    pricePerKmFcfa: 400,
    minPriceFcfa: 15000,
    isHeavy: true,
    waitingFeePer5MinFcfa: 500,
    cancelFeeFcfa: 1000,
    dailySubscriptionFcfa: 5000,
    returnFeeFcfa: 2000,
    active: true,
    sortOrder: 6,
  },
};

export const DEFAULT_SURCHARGES: Record<string, SurchargeConfig> = {
  extra_stop: {
    code: 'extra_stop',
    label: 'Arrêt supplémentaire',
    recipient: 'driver_commissionable',
    amountFcfa: 300,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [],
    active: true,
  },
  waiting_light: {
    code: 'waiting_light',
    label: 'Attente (moto/tricycle/voiture)',
    recipient: 'driver_commissionable',
    amountFcfa: 100,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [],
    active: true,
  },
  waiting_heavy: {
    code: 'waiting_heavy',
    label: 'Attente (bâchée/fourgonnette/camion)',
    recipient: 'driver_commissionable',
    amountFcfa: 500,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: true,
    options: [],
    active: true,
  },
  handling: {
    code: 'handling',
    label: 'Manutention (aide au chargement)',
    recipient: 'driver_commissionable',
    amountFcfa: 2000,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: true,
    options: [],
    active: true,
  },
  night: {
    code: 'night',
    label: 'Course de nuit (22 h – 6 h)',
    recipient: 'driver_commissionable',
    amountFcfa: 0,
    percentRate: 20,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [],
    active: true,
  },
  priority: {
    code: 'priority',
    label: 'Frais de priorité',
    recipient: 'driver_100pct',
    amountFcfa: 0,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [500, 1000, 2000],
    active: true,
  },
  cod_fee: {
    code: 'cod_fee',
    label: 'Frais d’encaissement vendeur (COD)',
    recipient: 'platform_100pct',
    amountFcfa: 200,
    percentRate: 1,
    thresholdFcfa: 20000,
    heavyOnly: false,
    options: [],
    active: true,
  },
  client_service_fee: {
    code: 'client_service_fee',
    label: 'Frais de service client',
    recipient: 'platform_100pct',
    amountFcfa: 0,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [],
    active: false,
  },
  rain_bonus: {
    code: 'rain_bonus',
    label: 'Bonus pluie (moto & tricycle)',
    recipient: 'driver_100pct',
    amountFcfa: 200,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [],
    active: true,
  },
  insurance: {
    code: 'insurance',
    label: 'Assurance colis (1 %, min 200 F)',
    recipient: 'platform_100pct',
    amountFcfa: 200,
    percentRate: 1,
    thresholdFcfa: 100000,
    heavyOnly: false,
    options: [],
    active: true,
  },
  return_fee: {
    code: 'return_fee',
    label: 'Frais de retour expéditeur (2 essais)',
    recipient: 'driver_commissionable',
    amountFcfa: 500,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [],
    active: true,
  },
  tip: {
    code: 'tip',
    label: 'Pourboire après livraison',
    recipient: 'driver_100pct',
    amountFcfa: 0,
    percentRate: 0,
    thresholdFcfa: 0,
    heavyOnly: false,
    options: [],
    active: true,
  },
};

export const DEFAULT_COMMISSION_RULES: Record<VehicleType, CommissionRuleConfig> = {
  moto: { vehicleCode: 'moto', commissionType: 'percent', value: 15, active: true },
  tricycle: { vehicleCode: 'tricycle', commissionType: 'percent', value: 15, active: true },
  voiture: { vehicleCode: 'voiture', commissionType: 'percent', value: 15, active: true },
  bachee: { vehicleCode: 'bachee', commissionType: 'percent', value: 12, active: true },
  fourgonnette: { vehicleCode: 'fourgonnette', commissionType: 'percent', value: 12, active: true },
  camion: { vehicleCode: 'camion', commissionType: 'percent', value: 10, active: true },
};

export const DEFAULT_PRICING_CATALOG: PricingCatalogConfig = {
  vehicles: DEFAULT_VEHICLE_TYPES,
  settings: DEFAULT_PRICING_SETTINGS,
  surcharges: DEFAULT_SURCHARGES,
  commissions: DEFAULT_COMMISSION_RULES,
  promotions: [],
};

export const DEFAULT_PRICING: Record<FixedPriceVehicleType, PricingRule> = {
  moto: {
    vehicleType: 'moto',
    baseFcfa: 1000,
    includedKm: 5,
    perKmFcfa: 50,
    minPriceFcfa: 1000,
    roundingStepFcfa: 50,
    extraStopFcfa: 300,
    commissionPct: 15,
    nightMultiplier: 1.2,
    nightStartHour: 22,
    nightEndHour: 6,
    codFeeFcfa: 200,
    active: true,
  },
  tricycle: {
    vehicleType: 'tricycle',
    baseFcfa: 2000,
    includedKm: 5,
    perKmFcfa: 100,
    minPriceFcfa: 2000,
    roundingStepFcfa: 50,
    extraStopFcfa: 300,
    commissionPct: 15,
    nightMultiplier: 1.2,
    nightStartHour: 22,
    nightEndHour: 6,
    codFeeFcfa: 200,
    active: true,
  },
  voiture: {
    vehicleType: 'voiture',
    baseFcfa: 2000,
    includedKm: 5,
    perKmFcfa: 100,
    minPriceFcfa: 2000,
    roundingStepFcfa: 50,
    extraStopFcfa: 300,
    commissionPct: 15,
    nightMultiplier: 1.2,
    nightStartHour: 22,
    nightEndHour: 6,
    codFeeFcfa: 200,
    active: true,
  },
  bachee: {
    vehicleType: 'bachee',
    baseFcfa: 5000,
    includedKm: 5,
    perKmFcfa: 200,
    minPriceFcfa: 5000,
    roundingStepFcfa: 50,
    extraStopFcfa: 300,
    commissionPct: 12,
    nightMultiplier: 1.2,
    nightStartHour: 22,
    nightEndHour: 6,
    codFeeFcfa: 200,
    active: true,
  },
  fourgonnette: {
    vehicleType: 'fourgonnette',
    baseFcfa: 7000,
    includedKm: 5,
    perKmFcfa: 250,
    minPriceFcfa: 7000,
    roundingStepFcfa: 50,
    extraStopFcfa: 300,
    commissionPct: 12,
    nightMultiplier: 1.2,
    nightStartHour: 22,
    nightEndHour: 6,
    codFeeFcfa: 200,
    active: true,
  },
  camion: {
    vehicleType: 'camion',
    baseFcfa: 15000,
    includedKm: 5,
    perKmFcfa: 400,
    minPriceFcfa: 15000,
    roundingStepFcfa: 50,
    extraStopFcfa: 300,
    commissionPct: 10,
    nightMultiplier: 1.2,
    nightStartHour: 22,
    nightEndHour: 6,
    codFeeFcfa: 200,
    active: true,
  },
};

export interface PricingOptions {
  extraStops?: number;
  waitingMinutes?: number;
  /** Nombre d'aides au chargement (uniquement bâchée / fourgonnette / camion). */
  handlingHelpers?: number;
  /** Raccourci booléen (= 1 aide au chargement). */
  loadingHelp?: boolean;
  roundTrip?: boolean;
  codAmountFcfa?: number;
  /** Frais de priorité (500 / 1 000 / 2 000 F), 100 % livreur (0 % commission). */
  priorityFeeFcfa?: number;
  /** Alias rétro-compatible de priorityFeeFcfa. */
  driverBoostFcfa?: number;
  /** Nombre de courses déjà livrées par le livreur (pour promos « N premières courses »). */
  driverCompletedOrders?: number;
  /** Valeur déclarée du colis (FCFA) pour assurance (obligatoire >= 100 000 F). */
  declaredValueFcfa?: number;
  /** Assurance colis activée par le client (1 %, min 200 F). */
  insuranceSelected?: boolean;
  /** Retour à l'expéditeur après 2 tentatives infructueuses. */
  returnToSender?: boolean;
  /** Mode pluie forcé pour simulation ou zone active. */
  rainMode?: boolean;
  /** Communes utilisées pour vérifier les zones en mode pluie. */
  pickupCommune?: string;
  dropoffCommune?: string;
  /** Livreur en abonnement journalier actif (0 % commission sur la journée). */
  driverSubscriptionActive?: boolean;
  /** Pourboire libre post-livraison (100 % livreur, 0 % commission). */
  tipFcfa?: number;
}

export interface ComputePriceInput {
  vehicleType: string;
  distanceMeters: number;
  options?: PricingOptions;
  /** Horodatage de référence (évalué en heure d'Abidjan, UTC+0). Par défaut : jour. */
  at?: Date;
  /** Catalogue complet issu de la base (repli sur DEFAULT_PRICING_CATALOG). */
  catalog?: Partial<PricingCatalogConfig>;
  /** Surcharge ponctuelle de la règle véhicule. */
  ruleOverride?: Partial<PricingRule>;
}

export interface PriceBreakdown {
  vehicleType: string;
  vehicleCode: string;
  vehicleName: string;
  isHeavy: boolean;
  distanceMeters: number;
  distanceKm: number;
  billedKm: number;
  includedKm: number;
  standardExtraKm: number;
  longDistanceKm: number;
  extraKm: number;
  baseFcfa: number;
  distanceFcfa: number;
  coursePriceFcfa: number;
  extraStopsCount: number;
  extraStopsFcfa: number;
  waitingMinutes: number;
  waitingFcfa: number;
  handlingHelpers: number;
  handlingFcfa: number;
  roundTripFcfa: number;
  returnFeeFcfa: number;
  optionsFcfa: number;
  isNight: boolean;
  nightMultiplier: number;
  nightSurchargeFcfa: number;
  rainModeActive: boolean;
  rainBonusFcfa: number;
  declaredValueFcfa: number;
  insuranceMandatory: boolean;
  insuranceApplied: boolean;
  insuranceFeeFcfa: number;
  mustReturnSameDay: boolean;
  valueReturnCutoffHour: number;
  tipFcfa: number;
  subtotalFcfa: number;
  roundingAdjustmentFcfa: number;
  commissionableFcfa: number;
  priorityFeeFcfa: number;
  driverBoostFcfa: number;
  codAmountFcfa: number;
  codFeeFcfa: number;
  clientServiceFeeFcfa: number;
  serviceTotalFcfa: number;
  totalFcfa: number;
  commissionMode: 'commission' | 'daily_subscription';
  driverSubscriptionActive: boolean;
  dailySubscriptionFeeFcfa: number;
  commissionType: CommissionType;
  commissionPct: number;
  commissionRuleValue: number;
  commissionPromotionId: string | null;
  commissionPromotionName: string | null;
  commissionFcfa: number;
  driverEarningFcfa: number;
  platformRevenueFcfa: number;
  cancelFeeFcfa: number;
}

/**
 * Abidjan (Africa/Abidjan) est en UTC+0 toute l'année (pas de changement d'heure).
 * Par défaut : course de nuit entre 22 h et 6 h.
 */
export function isNightInAbidjan(at: Date, nightStartHour = 22, nightEndHour = 6): boolean {
  const hour = at.getUTCHours();
  if (nightStartHour > nightEndHour) {
    return hour >= nightStartHour || hour < nightEndHour;
  }
  return hour >= nightStartHour && hour < nightEndHour;
}

/**
 * Arrondi de la distance réelle par la route au dixième de km (ex. 5 300 m → 5,3 km).
 */
export function roundDistanceKm(distanceMeters: number): number {
  return Math.round(distanceMeters / 100) / 10;
}

/**
 * Calcule les frais d'encaissement vendeur (COD) :
 * 200 F jusqu'à 20 000 F encaissés, puis +1 % sur la partie au-delà de 20 000 F.
 * 100 % plateforme.
 */
export function computeCodFeeFcfa(
  codAmountFcfa: number,
  surcharge: SurchargeConfig = DEFAULT_SURCHARGES.cod_fee!,
): number {
  if (!surcharge.active || codAmountFcfa <= 0) return 0;
  const excess = Math.max(0, codAmountFcfa - surcharge.thresholdFcfa);
  const pctFee = Math.round((excess * surcharge.percentRate) / 100);
  return surcharge.amountFcfa + pctFee;
}

/**
 * Sélectionne la meilleure promotion de commission applicable à une course.
 */
export function resolveActiveCommissionPromotion(
  promotions: readonly CommissionPromotionConfig[],
  vehicleCode: string,
  at: Date,
  driverCompletedOrders?: number,
): CommissionPromotionConfig | null {
  const nowMs = at.getTime();
  const matching = promotions.filter((promo) => {
    if (!promo.active) return false;
    const startMs = new Date(promo.startsAt).getTime();
    const endMs = new Date(promo.endsAt).getTime();
    if (nowMs < startMs || nowMs > endMs) return false;
    if (promo.vehicleCode !== null && promo.vehicleCode !== vehicleCode) return false;
    if (promo.firstNOrders !== null) {
      if (driverCompletedOrders === undefined || driverCompletedOrders >= promo.firstNOrders) {
        return false;
      }
    }
    return true;
  });

  if (matching.length === 0) return null;
  matching.sort((a, b) => {
    const aSpec = a.vehicleCode === vehicleCode ? 0 : 1;
    const bSpec = b.vehicleCode === vehicleCode ? 0 : 1;
    if (aSpec !== bSpec) return aSpec - bSpec;
    return a.value - b.value;
  });
  return matching[0] ?? null;
}

/**
 * Fonction centrale `computeQuote(vehicleType, distanceMeters, options, datetime, catalog)`.
 * Utilisée pour les devis, les tests de parité et le simulateur.
 */
export function computeQuote(
  vehicleType: string,
  distanceMeters: number,
  options: PricingOptions = {},
  datetime?: Date,
  catalog?: Partial<PricingCatalogConfig>,
  ruleOverride?: Partial<PricingRule>,
): PriceBreakdown {
  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    throw new RangeError(`Distance invalide : ${distanceMeters} m`);
  }

  const vehiclesMap = { ...DEFAULT_PRICING_CATALOG.vehicles, ...(catalog?.vehicles ?? {}) };
  const settings: PricingSettingsConfig = {
    ...DEFAULT_PRICING_SETTINGS,
    ...(catalog?.settings ?? {}),
  };
  const surcharges = { ...DEFAULT_SURCHARGES, ...(catalog?.surcharges ?? {}) };
  const commissions: Record<string, CommissionRuleConfig> = {
    ...DEFAULT_COMMISSION_RULES,
    ...(catalog?.commissions ?? {}),
  };
  const promotions = catalog?.promotions ?? DEFAULT_PRICING_CATALOG.promotions;

  const baseVehicle = vehiclesMap[vehicleType];
  if (!baseVehicle) {
    throw new Error(`Type de véhicule inconnu : ${vehicleType}`);
  }

  const veh: VehiclePricingConfig = {
    ...baseVehicle,
    ...(ruleOverride?.baseFcfa !== undefined ? { basePriceFcfa: ruleOverride.baseFcfa } : {}),
    ...(ruleOverride?.includedKm !== undefined ? { includedKm: ruleOverride.includedKm } : {}),
    ...(ruleOverride?.perKmFcfa !== undefined ? { pricePerKmFcfa: ruleOverride.perKmFcfa } : {}),
    ...(ruleOverride?.minPriceFcfa !== undefined ? { minPriceFcfa: ruleOverride.minPriceFcfa } : {}),
  };

  const extraStops = options.extraStops ?? 0;
  if (!Number.isInteger(extraStops) || extraStops < 0) {
    throw new RangeError(`Nombre d'arrêts supplémentaires invalide : ${extraStops}`);
  }

  const waitingMinutes = options.waitingMinutes ?? 0;
  if (!Number.isFinite(waitingMinutes) || waitingMinutes < 0) {
    throw new RangeError(`Durée d'attente invalide : ${waitingMinutes} min`);
  }

  const rawHandlingHelpers = options.handlingHelpers ?? (options.loadingHelp ? 1 : 0);
  if (!Number.isInteger(rawHandlingHelpers) || rawHandlingHelpers < 0) {
    throw new RangeError(`Nombre d'aides au chargement invalide : ${rawHandlingHelpers}`);
  }

  const codAmountFcfa = options.codAmountFcfa ?? 0;
  assertFcfaInteger(codAmountFcfa, "Montant d'encaissement");
  if (codAmountFcfa < 0) {
    throw new RangeError("Le montant d'encaissement ne peut pas être négatif");
  }

  const priorityFeeFcfa = options.priorityFeeFcfa ?? options.driverBoostFcfa ?? 0;
  assertFcfaInteger(priorityFeeFcfa, 'Frais de priorité');
  if (priorityFeeFcfa < 0) {
    throw new RangeError('Les frais de priorité ne peuvent pas être négatifs');
  }

  const declaredValueFcfa = options.declaredValueFcfa ?? 0;
  assertFcfaInteger(declaredValueFcfa, 'Valeur déclarée du colis');
  if (declaredValueFcfa < 0) {
    throw new RangeError('La valeur déclarée ne peut pas être négative');
  }

  const tipFcfa = options.tipFcfa ?? 0;
  assertFcfaInteger(tipFcfa, 'Pourboire');
  if (tipFcfa < 0) {
    throw new RangeError('Le pourboire ne peut pas être négatif');
  }

  // 1. Prix de la course selon distance réelle arrondie au dixième + remise longue distance > 20 km
  const distanceKm = roundDistanceKm(distanceMeters);
  const thresholdKm = settings.longDistanceThresholdKm;
  const discountFactor = 1 - settings.longDistanceDiscountPct / 100;

  const standardExtraKm = Number(
    Math.max(0, Math.min(distanceKm, thresholdKm) - veh.includedKm).toFixed(1),
  );
  const longDistanceKm = Number(
    Math.max(0, distanceKm - Math.max(thresholdKm, veh.includedKm)).toFixed(1),
  );
  const extraKm = Number((standardExtraKm + longDistanceKm).toFixed(1));

  const distanceFcfa = Math.round(
    standardExtraKm * veh.pricePerKmFcfa + longDistanceKm * veh.pricePerKmFcfa * discountFactor,
  );
  const coursePriceFcfa = Math.max(veh.basePriceFcfa + distanceFcfa, veh.minPriceFcfa);

  // 2. Suppléments soumis à commission
  const extraStopUnit =
    ruleOverride?.extraStopFcfa ?? (surcharges.extra_stop?.active ? surcharges.extra_stop.amountFcfa : 0);
  const extraStopsFcfa = extraStops * extraStopUnit;

  const billableWaitMin = Math.max(0, waitingMinutes - settings.waitingFreeMinutes);
  const waitTranches =
    billableWaitMin > 0 ? Math.ceil(billableWaitMin / Math.max(1, settings.waitingStepMinutes)) : 0;
  const waitingUnit = veh.isHeavy
    ? (surcharges.waiting_heavy?.active ? surcharges.waiting_heavy.amountFcfa : veh.waitingFeePer5MinFcfa)
    : (surcharges.waiting_light?.active ? surcharges.waiting_light.amountFcfa : veh.waitingFeePer5MinFcfa);
  const waitingFcfa = waitTranches * waitingUnit;

  const handlingHelpers = veh.isHeavy ? rawHandlingHelpers : 0;
  const handlingUnit = surcharges.handling?.active ? surcharges.handling.amountFcfa : 0;
  const handlingFcfa = handlingHelpers * handlingUnit;

  const roundTripFcfa = options.roundTrip
    ? Math.round((coursePriceFcfa * ROUND_TRIP_SURCHARGE_PCT) / 100)
    : 0;

  const nightStartHour = ruleOverride?.nightStartHour ?? settings.nightStartHour;
  const nightEndHour = ruleOverride?.nightEndHour ?? settings.nightEndHour;
  const isNight = datetime ? isNightInAbidjan(datetime, nightStartHour, nightEndHour) : false;
  const nightPct =
    ruleOverride?.nightMultiplier !== undefined
      ? Math.round((ruleOverride.nightMultiplier - 1) * 100)
      : surcharges.night?.active
        ? surcharges.night.percentRate
        : 0;
  const nightSurchargeFcfa =
    isNight && nightPct > 0 ? Math.round((coursePriceFcfa * nightPct) / 100) : 0;

  // Frais de retour expéditeur (500 F léger / 2 000 F lourd) : soumis à commission
  const returnFeeFcfa =
    options.returnToSender && (surcharges.return_fee?.active ?? true) ? veh.returnFeeFcfa : 0;

  const subtotalFcfa =
    coursePriceFcfa +
    extraStopsFcfa +
    waitingFcfa +
    handlingFcfa +
    roundTripFcfa +
    nightSurchargeFcfa +
    returnFeeFcfa;

  // 3. Suppléments hors commission
  // 3a. Bonus pluie (moto & tricycle uniquement, 100 % livreur)
  let rainModeActive = false;
  let rainBonusFcfa = 0;
  const rainCfg = surcharges.rain_bonus ?? DEFAULT_SURCHARGES.rain_bonus!;
  if (rainCfg.active && (vehicleType === 'moto' || vehicleType === 'tricycle')) {
    if (options.rainMode !== undefined) {
      rainModeActive = options.rainMode;
      rainBonusFcfa = rainModeActive ? rainCfg.amountFcfa || settings.rainBonusDefaultFcfa : 0;
    } else if (catalog?.rainZones && (options.pickupCommune || options.dropoffCommune)) {
      const matchedZone = catalog.rainZones.find(
        (z) =>
          z.active &&
          (z.commune === options.pickupCommune || z.commune === options.dropoffCommune),
      );
      if (matchedZone) {
        rainModeActive = true;
        rainBonusFcfa = matchedZone.bonusFcfa;
      }
    }
  }

  // 3b. Assurance colis (1 %, min 200 F ; obligatoire >= seuil configurable ; 100 % plateforme)
  const insCfg = surcharges.insurance ?? DEFAULT_SURCHARGES.insurance!;
  const insThreshold = insCfg.thresholdFcfa || settings.insuranceMandatoryThresholdFcfa;
  const insRate = insCfg.percentRate || settings.insuranceRatePct;
  const insMin = insCfg.amountFcfa || settings.insuranceMinFcfa;
  const insuranceMandatory = declaredValueFcfa >= insThreshold && declaredValueFcfa > 0;
  const insuranceApplied =
    insCfg.active && declaredValueFcfa > 0 && (Boolean(options.insuranceSelected) || insuranceMandatory);
  const insuranceFeeFcfa = insuranceApplied
    ? Math.max(insMin, Math.round((declaredValueFcfa * insRate) / 100))
    : 0;

  // 3c. Frais d'encaissement vendeur COD (100 % plateforme)
  const codSurcharge = surcharges.cod_fee ?? DEFAULT_SURCHARGES.cod_fee!;
  const codFeeFcfa = computeCodFeeFcfa(codAmountFcfa, codSurcharge);

  // 3d. Frais de service client (100 % plateforme)
  const serviceFeeCfg = surcharges.client_service_fee;
  const clientServiceFeeFcfa = serviceFeeCfg?.active
    ? serviceFeeCfg.amountFcfa + Math.round((subtotalFcfa * serviceFeeCfg.percentRate) / 100)
    : 0;

  // 4. Arrondi final au multiple de 50 FCFA supérieur
  const step = Math.max(1, ruleOverride?.roundingStepFcfa ?? settings.roundingStepFcfa);
  const rawClientTotal =
    subtotalFcfa +
    priorityFeeFcfa +
    rainBonusFcfa +
    insuranceFeeFcfa +
    codFeeFcfa +
    clientServiceFeeFcfa;
  const totalFcfa = Math.ceil(rawClientTotal / step) * step;
  const roundingAdjustmentFcfa = totalFcfa - rawClientTotal;
  const commissionableFcfa = subtotalFcfa + roundingAdjustmentFcfa;

  // 5. Abonnement journalier (0 % commission) vs Commission plateforme (≤ 15 % max) + promos
  const driverSubscriptionActive =
    settings.dailySubscriptionEnabled && Boolean(options.driverSubscriptionActive);

  const baseCommRule: CommissionRuleConfig = commissions[vehicleType] ?? {
    vehicleCode: vehicleType,
    commissionType: 'percent',
    value: 15,
    active: true,
  };
  let effectiveCommType: CommissionType = baseCommRule.commissionType;
  let effectiveCommValue =
    ruleOverride?.commissionPct !== undefined ? ruleOverride.commissionPct : baseCommRule.value;

  const promo =
    !driverSubscriptionActive && datetime
      ? resolveActiveCommissionPromotion(
          promotions,
          vehicleType,
          datetime,
          options.driverCompletedOrders,
        )
      : null;

  if (promo) {
    effectiveCommType = promo.commissionType;
    effectiveCommValue = promo.value;
  }

  let commissionFcfa = 0;
  if (driverSubscriptionActive) {
    commissionFcfa = 0;
  } else if (effectiveCommType === 'fixed') {
    commissionFcfa = Math.min(commissionableFcfa, Math.floor(Math.max(0, effectiveCommValue)));
  } else {
    const cappedPct = Math.min(MAX_COMMISSION_PCT, Math.max(0, effectiveCommValue));
    effectiveCommValue = cappedPct;
    commissionFcfa = Math.floor((commissionableFcfa * cappedPct) / 100);
  }

  const driverEarningFcfa =
    commissionableFcfa - commissionFcfa + priorityFeeFcfa + rainBonusFcfa + tipFcfa;
  const platformRevenueFcfa =
    commissionFcfa + codFeeFcfa + clientServiceFeeFcfa + insuranceFeeFcfa;

  return {
    vehicleType,
    vehicleCode: veh.code,
    vehicleName: veh.name,
    isHeavy: veh.isHeavy,
    distanceMeters,
    distanceKm,
    billedKm: distanceKm,
    includedKm: veh.includedKm,
    standardExtraKm,
    longDistanceKm,
    extraKm,
    baseFcfa: veh.basePriceFcfa,
    distanceFcfa,
    coursePriceFcfa,
    extraStopsCount: extraStops,
    extraStopsFcfa,
    waitingMinutes,
    waitingFcfa,
    handlingHelpers,
    handlingFcfa,
    roundTripFcfa,
    returnFeeFcfa,
    optionsFcfa: waitingFcfa + handlingFcfa + roundTripFcfa + returnFeeFcfa,
    isNight,
    nightMultiplier: isNight ? 1 + nightPct / 100 : 1,
    nightSurchargeFcfa,
    rainModeActive,
    rainBonusFcfa,
    declaredValueFcfa,
    insuranceMandatory,
    insuranceApplied,
    insuranceFeeFcfa,
    mustReturnSameDay: insuranceMandatory,
    valueReturnCutoffHour: settings.valueParcelReturnCutoffHour,
    tipFcfa,
    subtotalFcfa,
    roundingAdjustmentFcfa,
    commissionableFcfa,
    priorityFeeFcfa,
    driverBoostFcfa: priorityFeeFcfa,
    codAmountFcfa,
    codFeeFcfa,
    clientServiceFeeFcfa,
    serviceTotalFcfa: commissionableFcfa,
    totalFcfa,
    commissionMode: driverSubscriptionActive ? 'daily_subscription' : 'commission',
    driverSubscriptionActive,
    dailySubscriptionFeeFcfa: veh.dailySubscriptionFcfa,
    commissionType: effectiveCommType,
    commissionPct: driverSubscriptionActive
      ? 0
      : effectiveCommType === 'percent'
        ? effectiveCommValue
        : 0,
    commissionRuleValue: driverSubscriptionActive ? 0 : effectiveCommValue,
    commissionPromotionId: promo?.id ?? null,
    commissionPromotionName: promo?.name ?? null,
    commissionFcfa,
    driverEarningFcfa,
    platformRevenueFcfa,
    cancelFeeFcfa: veh.cancelFeeFcfa,
  };
}

/** Calcul rapide des frais d'assurance colis (1 %, min 200 F ; obligatoire >= seuil). */
export function computeInsuranceFeeFcfa(
  declaredValueFcfa: number,
  insuranceSelected: boolean,
  settings: Pick<
    PricingSettingsConfig,
    'insuranceMandatoryThresholdFcfa' | 'insuranceRatePct' | 'insuranceMinFcfa'
  > = DEFAULT_PRICING_SETTINGS,
): { mandatory: boolean; applied: boolean; feeFcfa: number } {
  if (!Number.isFinite(declaredValueFcfa) || declaredValueFcfa <= 0) {
    return { mandatory: false, applied: false, feeFcfa: 0 };
  }
  const mandatory = declaredValueFcfa >= settings.insuranceMandatoryThresholdFcfa;
  const applied = insuranceSelected || mandatory;
  const feeFcfa = applied
    ? Math.max(
        settings.insuranceMinFcfa,
        Math.round((declaredValueFcfa * settings.insuranceRatePct) / 100),
      )
    : 0;
  return { mandatory, applied, feeFcfa };
}

export interface DailySubscriptionComparison {
  hasSubscription: boolean;
  subscriptionFeeFcfa: number;
  commissionTotalFcfa: number;
  savingsWithSubscriptionFcfa: number;
  recommendation: 'subscription' | 'commission';
  message: string;
}

/** Comparateur quotidien du soir pour aider le livreur à choisir son mode du lendemain. */
export function computeDailySubscriptionComparison(input: {
  hasSubscription: boolean;
  subscriptionFeeFcfa: number;
  commissionTotalFcfa: number;
}): DailySubscriptionComparison {
  const { hasSubscription, subscriptionFeeFcfa, commissionTotalFcfa } = input;
  const savingsWithSubscriptionFcfa = commissionTotalFcfa - subscriptionFeeFcfa;
  const recommendation = savingsWithSubscriptionFcfa > 0 ? 'subscription' : 'commission';
  const subStr = formatFcfa(subscriptionFeeFcfa).replace(' FCFA', ' F');
  const commStr = formatFcfa(commissionTotalFcfa).replace(' FCFA', ' F');
  const message = hasSubscription
    ? `Aujourd'hui, avec l'abonnement tu as payé ${subStr} au lieu de ${commStr} de commission.`
    : `Aujourd'hui, avec l'abonnement tu aurais payé ${subStr} au lieu de ${commStr} de commission.`;

  return {
    hasSubscription,
    subscriptionFeeFcfa,
    commissionTotalFcfa,
    savingsWithSubscriptionFcfa,
    recommendation,
    message,
  };
}

/** Alias rétro-compatible vers `computeQuote`. */
export function computeOrderPrice(input: ComputePriceInput): PriceBreakdown {
  return computeQuote(
    input.vehicleType,
    input.distanceMeters,
    input.options,
    input.at,
    input.catalog,
    input.ruleOverride,
  );
}
