import { describe, expect, it } from 'vitest';

import {
  HEAVY_CANCELLATION_FEE_FCFA,
  LIGHT_CANCELLATION_FEE_FCFA,
  USER_ROLES,
  VEHICLE_META,
  VEHICLE_TYPES,
  evaluateClientCancellation,
  evaluateDriverCancellation,
  isDriverStatus,
  isStaffPermission,
  isUserRole,
  isVehicleType,
} from '../src';

describe('roles, vehicles & cancellation rules', () => {
  it('defines canonical roles and all 6 vehicles', () => {
    expect(USER_ROLES).toEqual(['client', 'livreur', 'admin']);
    expect(isUserRole('client')).toBe(true);
    expect(isUserRole('vendeur')).toBe(false);
    expect(isStaffPermission('dispatch')).toBe(true);
    expect(isDriverStatus('valide')).toBe(true);

    expect(VEHICLE_TYPES).toEqual([
      'moto',
      'tricycle',
      'voiture',
      'bachee',
      'fourgonnette',
      'camion',
    ]);
    expect(isVehicleType('fourgonnette')).toBe(true);
    expect(VEHICLE_META.moto.mvpActive).toBe(true);
    expect(VEHICLE_META.camion.quoteOnly).toBe(false);
    expect(VEHICLE_META.fourgonnette.isHeavy).toBe(true);
  });

  it('applies free before acceptance, 300 F light / 1 000 F heavy after acceptance, and driver cancel auto-suspend', () => {
    const now = new Date('2026-12-11T10:00:00Z');

    expect(evaluateClientCancellation('en_attente', now, now, 'moto')).toEqual({
      allowed: true,
      feeFcfa: 0,
      paidToDriver: false,
    });

    expect(evaluateClientCancellation('livreur_trouve', now, now, 'moto')).toMatchObject({
      allowed: true,
      feeFcfa: LIGHT_CANCELLATION_FEE_FCFA,
      paidToDriver: true,
    });

    expect(evaluateClientCancellation('arrive_ramassage', now, now, 'bachee')).toMatchObject({
      allowed: true,
      feeFcfa: HEAVY_CANCELLATION_FEE_FCFA,
      paidToDriver: true,
    });

    expect(evaluateClientCancellation('colis_recupere', now, now, 'moto')).toMatchObject({
      allowed: false,
      feeFcfa: 0,
    });

    expect(evaluateDriverCancellation(1, 3)).toEqual({
      clientFeeFcfa: 0,
      nextCancelCount: 2,
      shouldSuspend: false,
    });
    expect(evaluateDriverCancellation(2, 3)).toEqual({
      clientFeeFcfa: 0,
      nextCancelCount: 3,
      shouldSuspend: true,
    });
  });
});
