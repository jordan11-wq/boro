import { z } from 'https://esm.sh/zod@4.6.7';

const uuidSchema = z.string().uuid('Identifiant UUID invalide.');
const ciPhoneSchema = z.string().regex(/^\+225[0-9]{10}$/, 'Numéro +225 invalide.');
const vehicleSchema = z.string().regex(/^[a-z0-9_]+$/, 'Type de véhicule invalide.');
const paymentMethodSchema = z.enum([
  'especes',
  'wave',
  'orange_money',
  'mtn_momo',
  'moov_money',
  'portefeuille',
]);
const payerSchema = z.enum(['expediteur', 'destinataire']);

const ciPointSchema = z.object({
  lat: z.number().min(4.0).max(11.0),
  lng: z.number().min(-9.0).max(-2.0),
});

const pricingOptionsSchema = z
  .object({
    extraStops: z.number().int().min(0).max(5).optional(),
    waitingMinutes: z.number().int().min(0).max(300).optional(),
    handlingHelpers: z.number().int().min(0).max(4).optional(),
    loadingHelp: z.boolean().optional(),
    roundTrip: z.boolean().optional(),
    codAmountFcfa: z.number().int().min(0).max(500_000).optional(),
    priorityFeeFcfa: z.number().int().min(0).max(10_000).optional(),
    driverBoostFcfa: z.number().int().min(0).max(10_000).optional(),
    declaredValueFcfa: z.number().int().min(0).max(50_000_000).optional(),
    insuranceSelected: z.boolean().optional(),
    returnToSender: z.boolean().optional(),
    rainMode: z.boolean().optional(),
    pickupCommune: z.string().trim().max(80).optional(),
    dropoffCommune: z.string().trim().max(80).optional(),
    driverSubscriptionActive: z.boolean().optional(),
    tipFcfa: z.number().int().min(0).max(100_000).optional(),
  })
  .strict()
  .default({});

const stopSchema = z.object({
  commune: z.string().trim().min(2).max(80),
  landmarkText: z.string().trim().min(3).max(240),
  addressText: z.string().trim().max(240).nullable().optional(),
  contactName: z.string().trim().min(2).max(100),
  contactPhone: ciPhoneSchema,
  point: ciPointSchema,
});

export const quoteBodySchema = z
  .object({
    vehicleType: vehicleSchema,
    distanceMeters: z.number().int().min(100).max(200_000).optional(),
    stops: z.array(ciPointSchema).min(2).max(5).optional(),
    options: pricingOptionsSchema.optional(),
    at: z.string().datetime().nullable().optional(),
  })
  .refine((v) => typeof v.distanceMeters === 'number' || (Array.isArray(v.stops) && v.stops.length >= 2), {
    message: 'Fournissez soit distanceMeters, soit au moins 2 coordonnées GPS (stops).',
  });

export const createOrderBodySchema = z.object({
  vehicleType: vehicleSchema,
  distanceMeters: z.number().int().min(100).max(200_000),
  durationSeconds: z.number().int().min(60).max(86_400).default(900),
  stops: z.array(stopSchema).min(2).max(5),
  options: pricingOptionsSchema.optional(),
  paymentMethod: paymentMethodSchema.default('especes'),
  payer: payerSchema.default('expediteur'),
  category: z.string().trim().min(2).max(60).default('Colis'),
  note: z.string().trim().max(400).nullable().optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
});

export const offerRespondBodySchema = z.object({
  offerId: uuidSchema,
  decision: z.enum(['accept', 'refuse']),
});

export const orderActionBodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('cancel'),
    orderId: uuidSchema,
    reason: z.string().trim().min(2).max(240).default('Annulée par le client'),
  }),
  z.object({
    action: z.literal('reassign'),
    orderId: uuidSchema,
    reason: z.string().trim().min(2).max(240).default('Changement de livreur demandé par le client'),
  }),
  z.object({
    action: z.literal('transition'),
    orderId: uuidSchema,
    toStatus: z.enum([
      'arrive_ramassage',
      'colis_recupere',
      'en_route',
      'echec',
    ]),
    lat: z.number().min(-90).max(90).nullable().optional(),
    lng: z.number().min(-180).max(180).nullable().optional(),
    photoPath: z.string().trim().min(3).max(300).nullable().optional(),
    note: z.string().trim().max(400).nullable().optional(),
    clientEventId: z.string().trim().min(1).max(120).nullable().optional(),
  }),
]);

export const finalizeOrderBodySchema = z.object({
  orderId: uuidSchema,
  waitingMinutes: z.number().int().min(0).max(300).default(0),
  addedStops: z.number().int().min(0).max(5).default(0),
});

export const verifyDeliveryBodySchema = z.object({
  orderId: uuidSchema,
  code: z.string().trim().regex(/^\d{4}$/, 'Le code de remise doit contenir 4 chiffres.'),
  photoPath: z.string().trim().min(3).max(300),
  codConfirmed: z.boolean().default(false),
});

export const uploadUrlBodySchema = z.object({
  bucket: z.enum(['driver-docs', 'order-photos', 'avatars']),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']),
  sizeBytes: z.number().int().min(1).max(5_242_880),
});

export const paymentsInitBodySchema = z
  .object({
    purpose: z.enum(['order_payment', 'wallet_topup', 'cod_settlement']).default('wallet_topup'),
    orderId: uuidSchema.optional(),
    amountFcfa: z.number().int().min(500).max(500_000).optional(),
    paymentMethod: z.enum(['wave', 'orange_money', 'mtn_momo', 'moov_money']).default('wave'),
    providerLabel: z.string().trim().max(40).optional(),
    returnUrl: z.string().url().max(300).optional(),
  })
  .refine(
    (v) =>
      (v.purpose === 'order_payment' && Boolean(v.orderId)) ||
      (v.purpose !== 'order_payment' && typeof v.amountFcfa === 'number'),
    { message: 'orderId requis pour order_payment, amountFcfa requis pour recharge/COD.' },
  );

export const payoutRequestBodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('request'),
    amountFcfa: z.number().int().min(1_000).max(5_000_000),
    momoNumber: ciPhoneSchema.optional(),
    momoOperator: z.enum(['Wave', 'Orange Money', 'MTN MoMo', 'Moov Money']).optional(),
  }),
  z.object({
    action: z.literal('process'),
    payoutId: uuidSchema,
    status: z.enum(['envoye', 'echoue']),
    providerRef: z.string().trim().max(120).optional(),
    failureReason: z.string().trim().max(240).optional(),
  }),
]);

export const adminActionBodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('validate_driver'),
    driverId: uuidSchema,
  }),
  z.object({
    action: z.literal('reject_driver'),
    driverId: uuidSchema,
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    action: z.literal('suspend_driver'),
    driverId: uuidSchema,
    reason: z.string().trim().min(3).max(300),
  }),
  z.object({
    action: z.literal('assign_driver'),
    orderId: uuidSchema,
    driverId: uuidSchema,
  }),
  z.object({
    action: z.literal('resolve_report'),
    reportId: uuidSchema,
    resolution: z.string().trim().min(3).max(500),
    refundFcfa: z.number().int().min(0).max(500_000).default(0),
  }),
  z.object({
    action: z.literal('process_payout'),
    payoutId: uuidSchema,
    status: z.enum(['envoye', 'echoue']),
    providerRef: z.string().trim().max(120).optional(),
    failureReason: z.string().trim().max(240).optional(),
  }),
]);

export const notifyBodySchema = z.discriminatedUnion('channel', [
  z.object({
    channel: z.literal('push'),
    userIds: z.array(uuidSchema).min(1).max(20),
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(240),
    urgent: z.boolean().default(false),
    data: z.record(z.string(), z.string()).default({}),
  }),
  z.object({
    channel: z.literal('sms'),
    toPhone: ciPhoneSchema,
    message: z.string().trim().min(4).max(320),
  }),
]);
