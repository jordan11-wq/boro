import { describe, expect, it } from 'vitest';

import {
  CANCELLATION_FEE_FCFA,
  USER_ROLES,
  VEHICLE_META,
  VEHICLE_TYPES,
  evaluateClientCancellation,
  isDriverStatus,
  isStaffPermission,
  isUserRole,
  isVehicleType,
} from '../src';

describe('roles, vehicles & cancellation rules', () => {
  it('defines canonical roles and vehicles', () => {
    expect(USER_ROLES).toEqual(['client', 'livreur', 'admin']);
    expect(isUserRole('client')).toBe(true);
    expect(isUserRole('vendeur')).toBe(false);
    expect(isStaffPermission('dispatch')).toBe(true);
    expect(isDriverStatus('valide')).toBe(true);

    expect(VEHICLE_TYPES).toEqual(['moto', 'tricycle', 'voiture', 'bachee', 'camion']);
    expect(isVehicleType('moto')).toBe(true);
    expect(VEHICLE_META.moto.mvpActive).toBe(true);
    expect(VEHICLE_META.camion.quoteOnly).toBe(true);
  });

  it('applies free vs paid vs forbidden client cancellation rules', () => {
    const createdAt = new Date('2026-12-11T10:00:00Z');
    const withinTwoMin = new Date('2026-12-11T10:01:30Z');
    const afterTwoMin = new Date('2026-12-11T10:03:00Z');

    expect(evaluateClientCancellation('en_attente', createdAt, afterTwoMin)).toEqual({
      allowed: true,
      feeFcfa: 0,
    });

    expect(evaluateClientCancellation('livreur_trouve', createdAt, withinTwoMin)).toEqual({
      allowed: true,
      feeFcfa: 0,
    });

    expect(evaluateClientCancellation('livreur_trouve', createdAt, afterTwoMin)).toMatchObject({
      allowed: true,
      feeFcfa: CANCELLATION_FEE_FCFA,
    });

    expect(evaluateClientCancellation('colis_recupere', createdAt, withinTwoMin)).toMatchObject({
      allowed: false,
      feeFcfa: 0,
    });
  });
});
