import { describe, expect, it } from 'vitest';

import {
  InvalidOrderTransitionError,
  ORDER_STATUSES,
  TERMINAL_ORDER_STATUSES,
  assertOrderTransition,
  canTransitionOrder,
  isOrderStatus,
  isTerminalOrderStatus,
  type OrderStatus,
} from '../src';

describe('order status state machine', () => {
  it('defines the exact 8 canonical order statuses', () => {
    expect(ORDER_STATUSES).toEqual([
      'en_attente',
      'livreur_trouve',
      'arrive_ramassage',
      'colis_recupere',
      'en_route',
      'livre',
      'annule',
      'echec',
    ]);
    expect(isOrderStatus('en_attente')).toBe(true);
    expect(isOrderStatus('inconnu')).toBe(false);
  });

  it('allows all valid transitions in the delivery lifecycle', () => {
    const allowed: Array<[OrderStatus, OrderStatus]> = [
      ['en_attente', 'livreur_trouve'],
      ['en_attente', 'annule'],
      ['livreur_trouve', 'arrive_ramassage'],
      ['livreur_trouve', 'annule'],
      ['livreur_trouve', 'en_attente'],
      ['arrive_ramassage', 'colis_recupere'],
      ['arrive_ramassage', 'annule'],
      ['colis_recupere', 'en_route'],
      ['en_route', 'livre'],
      ['en_route', 'echec'],
    ];

    for (const [from, to] of allowed) {
      expect(canTransitionOrder(from, to)).toBe(true);
      expect(() => assertOrderTransition(from, to)).not.toThrow();
    }
  });

  it('blocks forbidden transitions and transitions out of terminal states', () => {
    const forbidden: Array<[OrderStatus, OrderStatus]> = [
      ['en_attente', 'livre'],
      ['en_attente', 'colis_recupere'],
      ['livreur_trouve', 'en_route'],
      ['colis_recupere', 'annule'],
      ['en_route', 'annule'],
      ['en_route', 'en_attente'],
      ['livre', 'en_route'],
      ['annule', 'en_attente'],
      ['echec', 'en_route'],
    ];

    for (const [from, to] of forbidden) {
      expect(canTransitionOrder(from, to)).toBe(false);
      expect(() => assertOrderTransition(from, to)).toThrow(InvalidOrderTransitionError);
    }

    for (const terminal of TERMINAL_ORDER_STATUSES) {
      expect(isTerminalOrderStatus(terminal)).toBe(true);
      for (const target of ORDER_STATUSES) {
        expect(canTransitionOrder(terminal, target)).toBe(false);
      }
    }
  });
});
