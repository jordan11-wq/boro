import { assertEquals } from 'https://deno.land/std@0.224.0/assert/mod.ts';

import {
  adminActionBodySchema,
  createOrderBodySchema,
  notifyBodySchema,
  offerRespondBodySchema,
  orderActionBodySchema,
  paymentsInitBodySchema,
  payoutRequestBodySchema,
  quoteBodySchema,
  uploadUrlBodySchema,
  verifyDeliveryBodySchema,
} from './schemas.ts';

const VALID_UUID = '11111111-1111-4111-8111-111111111111';

Deno.test('quoteBodySchema accepte distanceMeters ou stops en Côte d’Ivoire', () => {
  const byDistance = quoteBodySchema.safeParse({
    vehicleType: 'moto',
    distanceMeters: 8000,
  });
  assertEquals(byDistance.success, true);

  const byStops = quoteBodySchema.safeParse({
    vehicleType: 'moto',
    stops: [
      { lat: 5.3248, lng: -4.0211 },
      { lat: 5.2912, lng: -3.9912 },
    ],
  });
  assertEquals(byStops.success, true);

  const invalid = quoteBodySchema.safeParse({ vehicleType: 'moto' });
  assertEquals(invalid.success, false);
});

Deno.test('createOrderBodySchema exige des téléphones +225 à 10 chiffres', () => {
  const valid = createOrderBodySchema.safeParse({
    vehicleType: 'moto',
    distanceMeters: 6500,
    stops: [
      {
        commune: 'Marcory',
        landmarkText: 'Derrière la pharmacie Sainte-Anne',
        contactName: 'Awa Koné',
        contactPhone: '+2250701020304',
        point: { lat: 5.2912, lng: -3.9912 },
      },
      {
        commune: 'Plateau',
        landmarkText: 'Immeuble CCIA',
        contactName: 'Yao Kouassi',
        contactPhone: '+2250501020304',
        point: { lat: 5.3248, lng: -4.0211 },
      },
    ],
  });
  assertEquals(valid.success, true);

  const badPhone = createOrderBodySchema.safeParse({
    vehicleType: 'moto',
    distanceMeters: 6500,
    stops: [
      {
        commune: 'Marcory',
        landmarkText: 'Derrière la pharmacie',
        contactName: 'Awa',
        contactPhone: '0701020304',
        point: { lat: 5.2912, lng: -3.9912 },
      },
      {
        commune: 'Plateau',
        landmarkText: 'Immeuble CCIA',
        contactName: 'Yao',
        contactPhone: '+2250501020304',
        point: { lat: 5.3248, lng: -4.0211 },
      },
    ],
  });
  assertEquals(badPhone.success, false);
});

Deno.test('verifyDeliveryBodySchema exige un code à 4 chiffres et une photo', () => {
  assertEquals(
    verifyDeliveryBodySchema.safeParse({
      orderId: VALID_UUID,
      code: '4829',
      photoPath: 'driver-1/proof.jpg',
      codConfirmed: true,
    }).success,
    true,
  );
  assertEquals(
    verifyDeliveryBodySchema.safeParse({
      orderId: VALID_UUID,
      code: '48',
      photoPath: 'driver-1/proof.jpg',
    }).success,
    false,
  );
});

Deno.test('schémas Edge Functions (offres, transitions, upload, paiements, retraits, admin, notify)', () => {
  assertEquals(offerRespondBodySchema.safeParse({ offerId: VALID_UUID, decision: 'accept' }).success, true);
  assertEquals(
    orderActionBodySchema.safeParse({
      action: 'transition',
      orderId: VALID_UUID,
      toStatus: 'arrive_ramassage',
    }).success,
    true,
  );
  assertEquals(
    uploadUrlBodySchema.safeParse({
      bucket: 'order-photos',
      contentType: 'image/jpeg',
      sizeBytes: 180_000,
    }).success,
    true,
  );
  assertEquals(
    paymentsInitBodySchema.safeParse({
      purpose: 'wallet_topup',
      amountFcfa: 5000,
      paymentMethod: 'wave',
    }).success,
    true,
  );
  assertEquals(
    payoutRequestBodySchema.safeParse({
      action: 'request',
      amountFcfa: 10_000,
      momoNumber: '+2250701020304',
      momoOperator: 'Wave',
    }).success,
    true,
  );
  assertEquals(
    adminActionBodySchema.safeParse({
      action: 'validate_driver',
      driverId: VALID_UUID,
    }).success,
    true,
  );
  assertEquals(
    notifyBodySchema.safeParse({
      channel: 'sms',
      toPhone: '+2250701020304',
      message: 'Code de remise FastLivrô : 4829',
    }).success,
    true,
  );
});
