import type { OrderStatus } from './status';
import { VEHICLE_META, isVehicleType } from './vehicles';

/**
 * Règles d'annulation FastLivrô (parité avec `cancel_order_v2` en SQL) :
 * - Client avant acceptation livreur (`en_attente`) : gratuite (0 FCFA).
 * - Client après acceptation (`livreur_trouve` / `arrive_ramassage`) :
 *   300 FCFA (moto/tricycle/voiture) ou 1 000 FCFA (bâchée/fourgonnette/camion), reversés au livreur.
 * - Livreur : 0 FCFA pour le client + compteur d'annulations (suspension auto au-delà du seuil).
 */
export const FREE_CANCELLATION_WINDOW_SECONDS = 0;
export const LIGHT_CANCELLATION_FEE_FCFA = 300;
export const HEAVY_CANCELLATION_FEE_FCFA = 1000;
export const CANCELLATION_FEE_FCFA = LIGHT_CANCELLATION_FEE_FCFA;

export interface CancellationDecision {
  allowed: boolean;
  feeFcfa: number;
  paidToDriver: boolean;
  reason?: string;
}

export interface DriverCancellationDecision {
  clientFeeFcfa: number;
  nextCancelCount: number;
  shouldSuspend: boolean;
}

const CANCELLABLE_BY_CLIENT: readonly OrderStatus[] = [
  'en_attente',
  'livreur_trouve',
  'arrive_ramassage',
];

export function evaluateClientCancellation(
  status: OrderStatus,
  _createdAt?: Date,
  _now?: Date,
  vehicleCode = 'moto',
  customCancelFeeFcfa?: number,
): CancellationDecision {
  if (!CANCELLABLE_BY_CLIENT.includes(status)) {
    return {
      allowed: false,
      feeFcfa: 0,
      paidToDriver: false,
      reason: 'Annulation impossible une fois le colis récupéré ou la course terminée.',
    };
  }

  if (status === 'en_attente') {
    return { allowed: true, feeFcfa: 0, paidToDriver: false };
  }

  const isHeavy = isVehicleType(vehicleCode) ? VEHICLE_META[vehicleCode].isHeavy : false;
  const feeFcfa =
    customCancelFeeFcfa ?? (isHeavy ? HEAVY_CANCELLATION_FEE_FCFA : LIGHT_CANCELLATION_FEE_FCFA);

  return {
    allowed: true,
    feeFcfa,
    paidToDriver: true,
    reason: 'Frais de déplacement reversés à 100 % au livreur après acceptation.',
  };
}

export function evaluateDriverCancellation(
  currentCancelCount: number,
  maxCancelsBeforeSuspend = 3,
): DriverCancellationDecision {
  const nextCancelCount = Math.max(0, currentCancelCount) + 1;
  return {
    clientFeeFcfa: 0,
    nextCancelCount,
    shouldSuspend: nextCancelCount >= Math.max(1, maxCancelsBeforeSuspend),
  };
}
