import type { OrderStatus } from './status';

/**
 * Règles d'annulation côté client (parité avec `cancel_order` en SQL) :
 * - Gratuite si statut `en_attente` ou < 2 min après création.
 * - 500 FCFA (versés au livreur) si `livreur_trouve` ou `arrive_ramassage` après 2 min.
 * - Interdite à partir de `colis_recupere`.
 */
export const FREE_CANCELLATION_WINDOW_SECONDS = 120;
export const CANCELLATION_FEE_FCFA = 500;

export interface CancellationDecision {
  allowed: boolean;
  feeFcfa: number;
  reason?: string;
}

const CANCELLABLE_BY_CLIENT: readonly OrderStatus[] = [
  'en_attente',
  'livreur_trouve',
  'arrive_ramassage',
];

export function evaluateClientCancellation(
  status: OrderStatus,
  createdAt: Date,
  now: Date = new Date(),
): CancellationDecision {
  if (!CANCELLABLE_BY_CLIENT.includes(status)) {
    return {
      allowed: false,
      feeFcfa: 0,
      reason: 'Annulation impossible une fois le colis récupéré ou la course terminée.',
    };
  }

  if (status === 'en_attente') {
    return { allowed: true, feeFcfa: 0 };
  }

  const elapsedSeconds = (now.getTime() - createdAt.getTime()) / 1000;
  if (elapsedSeconds < FREE_CANCELLATION_WINDOW_SECONDS) {
    return { allowed: true, feeFcfa: 0 };
  }

  return {
    allowed: true,
    feeFcfa: CANCELLATION_FEE_FCFA,
    reason: 'Frais de déplacement versés au livreur après 2 minutes.',
  };
}
