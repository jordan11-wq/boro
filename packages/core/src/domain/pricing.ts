import { assertFcfaInteger } from './money';
import type { VehicleType } from './vehicles';

/**
 * Calcul unique du prix Nomax côté TypeScript.
 * Doit rester en parité exacte avec la fonction SQL `compute_price` dans backend/
 * (vérifiée via `packages/core/test/fixtures/pricing_cases.json`).
 *
 * Grille Moto Abidjan :
 * - Base 1 000 FCFA avec 5 km inclus (même commune, ex. Yopougon Siporex → Niangon Nord)
 * - +50 FCFA/km supplémentaire, arrondi à la centaine supérieure (ex. Yopougon → Adjamé = 1 200 FCFA)
 * - Bonus volontaire livreur (+100 / +200 / +300 FCFA) reversé à 100 % au livreur (0 % commission)
 */
export type FixedPriceVehicleType = Exclude<VehicleType, 'camion'>;

export interface PricingRule {
  vehicleType: FixedPriceVehicleType;
  baseFcfa: number;
  includedKm: number;
  perKmFcfa: number;
  roundingStepFcfa: number;
  extraStopFcfa: number;
  commissionPct: number;
  nightMultiplier: number;
  nightStartHour: number;
  nightEndHour: number;
  codFeeFcfa: number;
  active: boolean;
}

export const LOADING_HELP_FCFA = 2000;
export const ROUND_TRIP_SURCHARGE_PCT = 60;
export const DEFAULT_COD_FEE_FCFA = 200;
export const DRIVER_BOOST_OPTIONS = [0, 100, 200, 300] as const;

export const DEFAULT_PRICING: Record<FixedPriceVehicleType, PricingRule> = {
  moto: {
    vehicleType: 'moto',
    baseFcfa: 1000,
    includedKm: 5,
    perKmFcfa: 50,
    roundingStepFcfa: 100,
    extraStopFcfa: 300,
    commissionPct: 18,
    nightMultiplier: 1.2,
    nightStartHour: 21,
    nightEndHour: 6,
    codFeeFcfa: DEFAULT_COD_FEE_FCFA,
    active: true,
  },
  tricycle: {
    vehicleType: 'tricycle',
    baseFcfa: 2500,
    includedKm: 3,
    perKmFcfa: 250,
    roundingStepFcfa: 1,
    extraStopFcfa: 500,
    commissionPct: 18,
    nightMultiplier: 1.2,
    nightStartHour: 21,
    nightEndHour: 6,
    codFeeFcfa: DEFAULT_COD_FEE_FCFA,
    active: false,
  },
  voiture: {
    vehicleType: 'voiture',
    baseFcfa: 3000,
    includedKm: 3,
    perKmFcfa: 300,
    roundingStepFcfa: 1,
    extraStopFcfa: 600,
    commissionPct: 18,
    nightMultiplier: 1.2,
    nightStartHour: 21,
    nightEndHour: 6,
    codFeeFcfa: DEFAULT_COD_FEE_FCFA,
    active: false,
  },
  bachee: {
    vehicleType: 'bachee',
    baseFcfa: 10000,
    includedKm: 3,
    perKmFcfa: 500,
    roundingStepFcfa: 1,
    extraStopFcfa: 1000,
    commissionPct: 18,
    nightMultiplier: 1.2,
    nightStartHour: 21,
    nightEndHour: 6,
    codFeeFcfa: DEFAULT_COD_FEE_FCFA,
    active: false,
  },
};

export interface PricingOptions {
  extraStops?: number;
  loadingHelp?: boolean;
  roundTrip?: boolean;
  codAmountFcfa?: number;
  /** Ajustement volontaire client pour arranger le livreur (+100 / +200 / +300 FCFA, 100 % livreur). */
  driverBoostFcfa?: number;
}

export interface ComputePriceInput {
  vehicleType: VehicleType;
  distanceMeters: number;
  options?: PricingOptions;
  /** Horodatage de référence (évalué en heure d'Abidjan, UTC+0). Par défaut : midi (jour). */
  at?: Date;
  /** Surcharge optionnelle de la règle tarifaire (issue de la table `pricing`). */
  ruleOverride?: Partial<PricingRule>;
}

export interface PriceBreakdown {
  vehicleType: FixedPriceVehicleType;
  distanceMeters: number;
  billedKm: number;
  extraKm: number;
  baseFcfa: number;
  distanceFcfa: number;
  extraStopsFcfa: number;
  optionsFcfa: number;
  subtotalFcfa: number;
  isNight: boolean;
  nightMultiplier: number;
  nightSurchargeFcfa: number;
  driverBoostFcfa: number;
  serviceTotalFcfa: number;
  totalFcfa: number;
  commissionPct: number;
  commissionFcfa: number;
  driverEarningFcfa: number;
  codFeeFcfa: number;
}

/**
 * Abidjan (Africa/Abidjan) est en UTC+0 toute l'année (pas de changement d'heure).
 */
export function isNightInAbidjan(at: Date, nightStartHour = 21, nightEndHour = 6): boolean {
  const hour = at.getUTCHours();
  if (nightStartHour > nightEndHour) {
    return hour >= nightStartHour || hour < nightEndHour;
  }
  return hour >= nightStartHour && hour < nightEndHour;
}

export function computeOrderPrice(input: ComputePriceInput): PriceBreakdown {
  const { vehicleType, distanceMeters, options = {}, at, ruleOverride } = input;

  if (vehicleType === 'camion') {
    throw new Error('Le véhicule « camion » est tarifé uniquement sur devis.');
  }

  if (!Number.isFinite(distanceMeters) || distanceMeters < 0) {
    throw new RangeError(`Distance invalide : ${distanceMeters} m`);
  }

  const extraStops = options.extraStops ?? 0;
  if (!Number.isInteger(extraStops) || extraStops < 0) {
    throw new RangeError(`Nombre d'arrêts supplémentaires invalide : ${extraStops}`);
  }

  const codAmountFcfa = options.codAmountFcfa ?? 0;
  assertFcfaInteger(codAmountFcfa, "Montant d'encaissement");
  if (codAmountFcfa < 0) {
    throw new RangeError("Le montant d'encaissement ne peut pas être négatif");
  }

  const driverBoostFcfa = options.driverBoostFcfa ?? 0;
  assertFcfaInteger(driverBoostFcfa, 'Bonus livreur');
  if (driverBoostFcfa < 0) {
    throw new RangeError('Le bonus livreur ne peut pas être négatif');
  }

  const baseRule = DEFAULT_PRICING[vehicleType];
  const rule: PricingRule = {
    ...baseRule,
    ...ruleOverride,
    vehicleType,
  };

  const billedKm = Math.ceil(distanceMeters / 1000);
  const extraKm = Math.max(0, billedKm - rule.includedKm);

  const baseFcfa = rule.baseFcfa;
  const distanceFcfa = extraKm * rule.perKmFcfa;
  const extraStopsFcfa = extraStops * rule.extraStopFcfa;

  const loadingHelpFcfa = options.loadingHelp ? LOADING_HELP_FCFA : 0;
  const roundTripFcfa = options.roundTrip
    ? Math.round(((baseFcfa + distanceFcfa) * ROUND_TRIP_SURCHARGE_PCT) / 100)
    : 0;
  const optionsFcfa = loadingHelpFcfa + roundTripFcfa;

  const subtotalFcfa = baseFcfa + distanceFcfa + extraStopsFcfa + optionsFcfa;
  const isNight = at ? isNightInAbidjan(at, rule.nightStartHour, rule.nightEndHour) : false;
  const rawServiceTotal = isNight
    ? Math.round(subtotalFcfa * rule.nightMultiplier)
    : subtotalFcfa;

  const step = Math.max(1, rule.roundingStepFcfa);
  const serviceTotalFcfa = Math.ceil(rawServiceTotal / step) * step;
  const nightSurchargeFcfa = isNight ? serviceTotalFcfa - subtotalFcfa : 0;

  const commissionFcfa = Math.round((serviceTotalFcfa * rule.commissionPct) / 100);
  const driverEarningFcfa = serviceTotalFcfa - commissionFcfa + driverBoostFcfa;
  const totalFcfa = serviceTotalFcfa + driverBoostFcfa;
  const codFeeFcfa = codAmountFcfa > 0 ? rule.codFeeFcfa : 0;

  return {
    vehicleType,
    distanceMeters,
    billedKm,
    extraKm,
    baseFcfa,
    distanceFcfa,
    extraStopsFcfa,
    optionsFcfa,
    subtotalFcfa,
    isNight,
    nightMultiplier: isNight ? rule.nightMultiplier : 1,
    nightSurchargeFcfa,
    driverBoostFcfa,
    serviceTotalFcfa,
    totalFcfa,
    commissionPct: rule.commissionPct,
    commissionFcfa,
    driverEarningFcfa,
    codFeeFcfa,
  };
}
