import { describe, expect, it } from 'vitest';

import {
  computeOrderPrice,
  isNightInAbidjan,
  type FixedPriceVehicleType,
  type PricingOptions,
} from '../src';
import pricingCases from './fixtures/pricing_cases.json';

interface PricingFixture {
  name: string;
  vehicleType: FixedPriceVehicleType;
  distanceMeters: number;
  at: string;
  options: PricingOptions;
  expected: {
    billedKm: number;
    extraKm: number;
    totalFcfa: number;
    commissionFcfa: number;
    driverEarningFcfa: number;
    isNight: boolean;
    codFeeFcfa: number;
  };
}

describe('pricing (computeOrderPrice)', () => {
  it.each(pricingCases as PricingFixture[])('$name', (fixture) => {
    const result = computeOrderPrice({
      vehicleType: fixture.vehicleType,
      distanceMeters: fixture.distanceMeters,
      at: new Date(fixture.at),
      options: fixture.options,
    });

    expect(result.billedKm).toBe(fixture.expected.billedKm);
    expect(result.extraKm).toBe(fixture.expected.extraKm);
    expect(result.totalFcfa).toBe(fixture.expected.totalFcfa);
    expect(result.commissionFcfa).toBe(fixture.expected.commissionFcfa);
    expect(result.driverEarningFcfa).toBe(fixture.expected.driverEarningFcfa);
    expect(result.commissionFcfa + result.driverEarningFcfa).toBe(result.totalFcfa);
    expect(result.isNight).toBe(fixture.expected.isNight);
    expect(result.codFeeFcfa).toBe(fixture.expected.codFeeFcfa);
  });

  it('evaluates Abidjan night boundaries accurately (21:00–05:59)', () => {
    expect(isNightInAbidjan(new Date('2026-12-11T20:59:59Z'))).toBe(false);
    expect(isNightInAbidjan(new Date('2026-12-11T21:00:00Z'))).toBe(true);
    expect(isNightInAbidjan(new Date('2026-12-11T05:59:59Z'))).toBe(true);
    expect(isNightInAbidjan(new Date('2026-12-11T06:00:00Z'))).toBe(false);
  });

  it('rejects camion (quote-only) and invalid inputs', () => {
    expect(() =>
      computeOrderPrice({ vehicleType: 'camion', distanceMeters: 10000 }),
    ).toThrow(/devis/i);

    expect(() =>
      computeOrderPrice({ vehicleType: 'moto', distanceMeters: -100 }),
    ).toThrow(RangeError);

    expect(() =>
      computeOrderPrice({
        vehicleType: 'moto',
        distanceMeters: 5000,
        options: { extraStops: -1 },
      }),
    ).toThrow(RangeError);
  });
});
