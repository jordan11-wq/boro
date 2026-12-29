/**
 * Définition unique des statuts de course FastLivrô et de leur machine d'états.
 * Doit rester strictement identique à l'énumération SQL `order_status` dans backend/.
 */
export const ORDER_STATUSES = [
  'en_attente',
  'livreur_trouve',
  'arrive_ramassage',
  'colis_recupere',
  'en_route',
  'livre',
  'annule',
  'echec',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const TERMINAL_ORDER_STATUSES: readonly OrderStatus[] = ['livre', 'annule', 'echec'];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  en_attente: 'En attente',
  livreur_trouve: 'Livreur trouvé',
  arrive_ramassage: 'Arrivé au ramassage',
  colis_recupere: 'Colis récupéré',
  en_route: 'En route',
  livre: 'Livré',
  annule: 'Annulé',
  echec: 'Échec',
};

export type StatusTone = 'success' | 'info' | 'warning' | 'danger';

export const ORDER_STATUS_TONES: Record<OrderStatus, StatusTone> = {
  en_attente: 'warning',
  livreur_trouve: 'info',
  arrive_ramassage: 'warning',
  colis_recupere: 'warning',
  en_route: 'info',
  livre: 'success',
  annule: 'danger',
  echec: 'danger',
};

export const ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  en_attente: ['livreur_trouve', 'annule'],
  livreur_trouve: ['arrive_ramassage', 'annule', 'en_attente'],
  arrive_ramassage: ['colis_recupere', 'annule'],
  colis_recupere: ['en_route'],
  en_route: ['livre', 'echec'],
  livre: [],
  annule: [],
  echec: [],
};

export class InvalidOrderTransitionError extends Error {
  readonly from: OrderStatus;
  readonly to: OrderStatus;

  constructor(from: OrderStatus, to: OrderStatus) {
    super(`Transition de course interdite : ${from} → ${to}`);
    this.name = 'InvalidOrderTransitionError';
    this.from = from;
    this.to = to;
  }
}

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUSES as readonly string[]).includes(value);
}

export function isTerminalOrderStatus(status: OrderStatus): boolean {
  return TERMINAL_ORDER_STATUSES.includes(status);
}

export function canTransitionOrder(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export function assertOrderTransition(from: OrderStatus, to: OrderStatus): void {
  if (!canTransitionOrder(from, to)) {
    throw new InvalidOrderTransitionError(from, to);
  }
}
