import { describe, expect, it } from 'vitest';

import {
  DEFAULT_COMMISSION_RULES,
  DEFAULT_PRICING_CATALOG,
  DEFAULT_SURCHARGES,
  computeCodFeeFcfa,
  computeDailySubscriptionComparison,
  computeInsuranceFeeFcfa,
  computeOrderPrice,
  computeQuote,
  isNightInAbidjan,
  type CommissionPromotionConfig,
  type PricingCatalogConfig,
  type PricingOptions,
} from '../src';
import pricingCases from './fixtures/pricing_cases.json';

/** Grille de référence utilisée pour vérifier les 9 cas théoriques de formule. */
const SPEC_REFERENCE_CATALOG: Partial<PricingCatalogConfig> = {
  vehicles: {
    ...DEFAULT_PRICING_CATALOG.vehicles,
    moto: { ...DEFAULT_PRICING_CATALOG.vehicles.moto!, basePriceFcfa: 1000, includedKm: 3, pricePerKmFcfa: 200, minPriceFcfa: 1000 },
    tricycle: { ...DEFAULT_PRICING_CATALOG.vehicles.tricycle!, basePriceFcfa: 2500, includedKm: 3, pricePerKmFcfa: 250, minPriceFcfa: 2500 },
    voiture: { ...DEFAULT_PRICING_CATALOG.vehicles.voiture!, basePriceFcfa: 2500, includedKm: 3, pricePerKmFcfa: 250, minPriceFcfa: 2500 },
    bachee: { ...DEFAULT_PRICING_CATALOG.vehicles.bachee!, basePriceFcfa: 8000, includedKm: 5, pricePerKmFcfa: 500, minPriceFcfa: 8000 },
    fourgonnette: { ...DEFAULT_PRICING_CATALOG.vehicles.fourgonnette!, basePriceFcfa: 10000, includedKm: 5, pricePerKmFcfa: 600, minPriceFcfa: 10000 },
    camion: { ...DEFAULT_PRICING_CATALOG.vehicles.camion!, basePriceFcfa: 25000, includedKm: 5, pricePerKmFcfa: 900, minPriceFcfa: 25000 },
  },
};

interface PricingFixture {
  name: string;
  vehicleType: string;
  distanceMeters: number;
  at: string;
  options: PricingOptions;
  expected: {
    distanceKm: number;
    totalFcfa: number;
    commissionFcfa: number;
    driverEarningFcfa: number;
    platformRevenueFcfa: number;
    isNight: boolean;
    codFeeFcfa: number;
  };
}

describe('pricing & commissions engine (computeQuote)', () => {
  it.each(pricingCases as PricingFixture[])('$name', (fixture) => {
    const result = computeQuote(
      fixture.vehicleType,
      fixture.distanceMeters,
      fixture.options,
      new Date(fixture.at),
      SPEC_REFERENCE_CATALOG,
    );

    expect(result.distanceKm).toBe(fixture.expected.distanceKm);
    expect(result.totalFcfa).toBe(fixture.expected.totalFcfa);
    expect(result.commissionFcfa).toBe(fixture.expected.commissionFcfa);
    expect(result.driverEarningFcfa).toBe(fixture.expected.driverEarningFcfa);
    expect(result.platformRevenueFcfa).toBe(fixture.expected.platformRevenueFcfa);
    expect(result.driverEarningFcfa + result.platformRevenueFcfa).toBe(result.totalFcfa);
    expect(result.isNight).toBe(fixture.expected.isNight);
    expect(result.codFeeFcfa).toBe(fixture.expected.codFeeFcfa);
  });

  it('keeps Abidjan launch pricing affordable even on long cross-city routes (Yopougon → Bingerville)', () => {
    const day = new Date('2026-12-11T14:00:00Z');
    // Moto : 5 km inclus à 1 000 F, puis 50 F/km (-20 % > 20 km)
    expect(computeQuote('moto', 4000, {}, day).totalFcfa).toBe(1000);
    expect(computeQuote('moto', 8000, {}, day).totalFcfa).toBe(1150);
    expect(computeQuote('moto', 28000, {}, day).totalFcfa).toBe(2100);
    expect(computeQuote('moto', 37000, {}, day).totalFcfa).toBe(2450);

    // Autres véhicules sur 37 km (Yopougon -> Bingerville / Gonzagueville)
    expect(computeQuote('tricycle', 37000, {}, day).totalFcfa).toBe(4900);
    expect(computeQuote('voiture', 37000, {}, day).totalFcfa).toBe(4900);
    expect(computeQuote('bachee', 37000, {}, day).totalFcfa).toBe(10750);
    expect(computeQuote('fourgonnette', 37000, {}, day).totalFcfa).toBe(14150);
    expect(computeQuote('camion', 37000, {}, day).totalFcfa).toBe(26450);
  });

  it('evaluates Abidjan night boundaries accurately (22:00–05:59)', () => {
    expect(isNightInAbidjan(new Date('2026-12-11T21:59:59Z'))).toBe(false);
    expect(isNightInAbidjan(new Date('2026-12-11T22:00:00Z'))).toBe(true);
    expect(isNightInAbidjan(new Date('2026-12-11T05:59:59Z'))).toBe(true);
    expect(isNightInAbidjan(new Date('2026-12-11T06:00:00Z'))).toBe(false);
  });

  it('applies waiting fees (10 min free, then 100 F/5min light, 500 F/5min heavy) & heavy-only handling', () => {
    // Moto : 10 min gratuit -> 0 F ; 16 min -> 2 tranches × 100 F = 200 F ; manutention ignorée sur moto
    const motoWait = computeQuote(
      'moto',
      8000,
      { waitingMinutes: 16, handlingHelpers: 2 },
      new Date('2026-12-11T14:00:00Z'),
      SPEC_REFERENCE_CATALOG,
    );
    expect(motoWait.waitingFcfa).toBe(200);
    expect(motoWait.handlingFcfa).toBe(0);
    expect(motoWait.totalFcfa).toBe(2200);
    expect(motoWait.commissionFcfa).toBe(330);

    // Fourgonnette (lourd) : 16 min attente -> 2 × 500 F = 1 000 F ; 2 aides manutention -> 4 000 F
    const vanHeavy = computeQuote(
      'fourgonnette',
      5000,
      { waitingMinutes: 16, handlingHelpers: 2 },
      new Date('2026-12-11T14:00:00Z'),
      SPEC_REFERENCE_CATALOG,
    );
    expect(vanHeavy.coursePriceFcfa).toBe(10000);
    expect(vanHeavy.waitingFcfa).toBe(1000);
    expect(vanHeavy.handlingFcfa).toBe(4000);
    expect(vanHeavy.totalFcfa).toBe(15000);
    expect(vanHeavy.commissionFcfa).toBe(1800); // 12 %
    expect(vanHeavy.driverEarningFcfa).toBe(13200);
  });

  it('computes COD fees accurately (200 F <= 20 000 F, +1 % above) & optional client service fee', () => {
    expect(computeCodFeeFcfa(0)).toBe(0);
    expect(computeCodFeeFcfa(15000)).toBe(200);
    expect(computeCodFeeFcfa(20000)).toBe(200);
    expect(computeCodFeeFcfa(30000)).toBe(300);
    expect(computeCodFeeFcfa(120000)).toBe(1200);

    const withServiceFee = computeQuote(
      'moto',
      8000,
      {},
      new Date('2026-12-11T14:00:00Z'),
      {
        ...SPEC_REFERENCE_CATALOG,
        surcharges: {
          ...DEFAULT_SURCHARGES,
          client_service_fee: {
            ...DEFAULT_SURCHARGES.client_service_fee!,
            amountFcfa: 150,
            active: true,
          },
        },
      },
    );
    expect(withServiceFee.clientServiceFeeFcfa).toBe(150);
    expect(withServiceFee.totalFcfa).toBe(2150);
    expect(withServiceFee.commissionFcfa).toBe(300); // pas de commission sur frais de service
    expect(withServiceFee.platformRevenueFcfa).toBe(450); // 300 + 150
  });

  it('enforces 15 % max commission cap, supports fixed-fee commission, and applies active promotions', () => {
    // Plafond strict 15 % même si un override tente 25 %
    const capped = computeQuote(
      'moto',
      8000,
      {},
      new Date('2026-12-11T14:00:00Z'),
      {
        ...SPEC_REFERENCE_CATALOG,
        commissions: {
          ...DEFAULT_COMMISSION_RULES,
          moto: { vehicleCode: 'moto', commissionType: 'percent', value: 25, active: true },
        },
      },
    );
    expect(capped.commissionPct).toBe(15);
    expect(capped.commissionFcfa).toBe(300);

    // Forfait fixe par course (ex. 250 F fixe)
    const fixedComm = computeQuote(
      'moto',
      8000,
      {},
      new Date('2026-12-11T14:00:00Z'),
      {
        ...SPEC_REFERENCE_CATALOG,
        commissions: {
          ...DEFAULT_COMMISSION_RULES,
          moto: { vehicleCode: 'moto', commissionType: 'fixed', value: 250, active: true },
        },
      },
    );
    expect(fixedComm.commissionType).toBe('fixed');
    expect(fixedComm.commissionFcfa).toBe(250);
    expect(fixedComm.driverEarningFcfa).toBe(1750);

    // Promo lancement 0 % pour les 10 premières courses d'un nouveau livreur
    const promos: CommissionPromotionConfig[] = [
      {
        id: 'promo-launch',
        name: 'Lancement 0 % nouveaux livreurs',
        vehicleCode: null,
        commissionType: 'percent',
        value: 0,
        startsAt: '2026-12-01T00:00:00Z',
        endsAt: '2026-12-31T23:59:59Z',
        firstNOrders: 10,
        active: true,
      },
    ];

    const newDriverQuote = computeQuote(
      'moto',
      8000,
      { driverCompletedOrders: 4 },
      new Date('2026-12-15T12:00:00Z'),
      { ...SPEC_REFERENCE_CATALOG, promotions: promos },
    );
    expect(newDriverQuote.commissionFcfa).toBe(0);
    expect(newDriverQuote.driverEarningFcfa).toBe(2000);
    expect(newDriverQuote.commissionPromotionId).toBe('promo-launch');

    const veteranDriverQuote = computeQuote(
      'moto',
      8000,
      { driverCompletedOrders: 10 },
      new Date('2026-12-15T12:00:00Z'),
      { ...SPEC_REFERENCE_CATALOG, promotions: promos },
    );
    expect(veteranDriverQuote.commissionFcfa).toBe(300);
    expect(veteranDriverQuote.commissionPromotionId).toBeNull();
  });

  it('supports adding a brand-new vehicle type dynamically from DB config without code changes', () => {
    const customCatalog = {
      ...DEFAULT_PRICING_CATALOG,
      vehicles: {
        ...DEFAULT_PRICING_CATALOG.vehicles,
        velo_cargo: {
          code: 'velo_cargo',
          name: 'Cargo écologique',
          icon: 'tricycle',
          description: 'Livraison centre-ville',
          lengthCm: 100,
          widthCm: 70,
          heightCm: 70,
          maxWeightKg: 80,
          basePriceFcfa: 1200,
          includedKm: 3,
          pricePerKmFcfa: 150,
          minPriceFcfa: 1200,
          isHeavy: false,
          waitingFeePer5MinFcfa: 100,
          cancelFeeFcfa: 300,
          dailySubscriptionFcfa: 1000,
          returnFeeFcfa: 500,
          active: true,
          sortOrder: 7,
        },
      },
      commissions: {
        ...DEFAULT_COMMISSION_RULES,
        velo_cargo: { vehicleCode: 'velo_cargo', commissionType: 'percent' as const, value: 10, active: true },
      },
    };

    const quote = computeQuote('velo_cargo', 5000, {}, new Date('2026-12-11T14:00:00Z'), customCatalog);
    expect(quote.totalFcfa).toBe(1500);
    expect(quote.commissionFcfa).toBe(150);
    expect(quote.driverEarningFcfa).toBe(1350);
  });

  it('handles rain mode by commune (moto/tricycle only), mandatory insurance >= 100 000 F, return fees & subscription comparison', () => {
    const day = new Date('2026-12-11T14:00:00Z');
    const rainCatalog: Partial<PricingCatalogConfig> = {
      ...SPEC_REFERENCE_CATALOG,
      rainZones: [{ commune: 'Yopougon', active: true, bonusFcfa: 200 }],
    };

    // Pluie active sur Yopougon -> +200 F pour Moto, 0 F pour Voiture
    const motoRain = computeQuote('moto', 8000, { pickupCommune: 'Yopougon' }, day, rainCatalog);
    expect(motoRain.rainModeActive).toBe(true);
    expect(motoRain.rainBonusFcfa).toBe(200);
    expect(motoRain.totalFcfa).toBe(2200);
    expect(motoRain.driverEarningFcfa).toBe(1900);

    const carRain = computeQuote('voiture', 5000, { pickupCommune: 'Yopougon' }, day, rainCatalog);
    expect(carRain.rainModeActive).toBe(false);
    expect(carRain.rainBonusFcfa).toBe(0);

    // Assurance minimum 200 F et obligatoire >= 100 000 F (colis de valeur -> retour avant 20 h)
    expect(computeInsuranceFeeFcfa(10000, true)).toEqual({ mandatory: false, applied: true, feeFcfa: 200 });
    expect(computeInsuranceFeeFcfa(50000, true)).toEqual({ mandatory: false, applied: true, feeFcfa: 500 });
    expect(computeInsuranceFeeFcfa(120000, false)).toEqual({ mandatory: true, applied: true, feeFcfa: 1200 });

    const valueParcel = computeQuote('moto', 8000, { declaredValueFcfa: 120000 }, day, SPEC_REFERENCE_CATALOG);
    expect(valueParcel.insuranceMandatory).toBe(true);
    expect(valueParcel.insuranceFeeFcfa).toBe(1200);
    expect(valueParcel.mustReturnSameDay).toBe(true);
    expect(valueParcel.valueReturnCutoffHour).toBe(20);
    expect(valueParcel.totalFcfa).toBe(3200);
    expect(valueParcel.commissionFcfa).toBe(300);

    // Frais de retour expéditeur : 500 F moto / 2 000 F bâchée (commission appliquée)
    const motoReturn = computeQuote('moto', 8000, { returnToSender: true }, day, SPEC_REFERENCE_CATALOG);
    expect(motoReturn.returnFeeFcfa).toBe(500);
    expect(motoReturn.totalFcfa).toBe(2500);
    expect(motoReturn.commissionFcfa).toBe(375);

    const truckReturn = computeQuote('bachee', 5000, { returnToSender: true }, day, SPEC_REFERENCE_CATALOG);
    expect(truckReturn.returnFeeFcfa).toBe(2000);
    expect(truckReturn.totalFcfa).toBe(10000);
    expect(truckReturn.commissionFcfa).toBe(1200);

    // Comparateur quotidien du soir
    const cmp = computeDailySubscriptionComparison({
      hasSubscription: false,
      subscriptionFeeFcfa: 1000,
      commissionTotalFcfa: 1650,
    });
    expect(cmp.recommendation).toBe('subscription');
    expect(cmp.savingsWithSubscriptionFcfa).toBe(650);
    expect(cmp.message).toContain('1 000 F');
  });

  it('rejects unknown vehicle and negative inputs', () => {
    expect(() => computeOrderPrice({ vehicleType: 'helicoptere', distanceMeters: 1000 })).toThrow(
      /inconnu/i,
    );
    expect(() => computeOrderPrice({ vehicleType: 'moto', distanceMeters: -100 })).toThrow(
      RangeError,
    );
    expect(() =>
      computeOrderPrice({ vehicleType: 'moto', distanceMeters: 5000, options: { extraStops: -1 } }),
    ).toThrow(RangeError);
  });
});
