import { z } from 'zod';

import { normalizeCiPhone } from '../domain/phone';
import { ACCOUNT_TYPES } from '../domain/roles';
import { VEHICLE_TYPES } from '../domain/vehicles';

export const ciPhoneSchema = z
  .string()
  .min(8, 'Numéro de téléphone trop court')
  .transform((val, ctx) => {
    try {
      return normalizeCiPhone(val);
    } catch (error) {
      ctx.addIssue({
        code: 'custom',
        message: error instanceof Error ? error.message : 'Numéro +225 invalide',
      });
      return z.NEVER;
    }
  });

export const geoPointSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const addressStopSchema = z.object({
  commune: z.string().min(2, 'Commune requise'),
  landmarkText: z.string().min(4, 'Indiquez un repère précis'),
  addressText: z.string().optional(),
  contactName: z.string().min(2, 'Nom du contact requis'),
  contactPhone: ciPhoneSchema,
  point: geoPointSchema,
});

export const paymentMethodSchema = z.enum([
  'especes',
  'wave',
  'orange_money',
  'mtn_momo',
  'moov_money',
  'portefeuille',
]);

export const payerSchema = z.enum(['expediteur', 'destinataire']);

export const createOrderInputSchema = z.object({
  clientId: z.string().min(1),
  vehicleType: z.enum(VEHICLE_TYPES),
  distanceMeters: z.number().int().min(100),
  durationSeconds: z.number().int().min(60),
  pickup: addressStopSchema,
  dropoff: addressStopSchema,
  category: z.string().min(2).default('Colis'),
  note: z.string().max(400).optional(),
  paymentMethod: paymentMethodSchema.default('especes'),
  payer: payerSchema.default('expediteur'),
  options: z
    .object({
      extraStops: z.number().int().min(0).max(10).optional(),
      loadingHelp: z.boolean().optional(),
      roundTrip: z.boolean().optional(),
      codAmountFcfa: z.number().int().min(0).optional(),
      driverBoostFcfa: z.number().int().min(0).max(5000).optional(),
    })
    .optional(),
});

export const clientProfileSchema = z.object({
  fullName: z.string().min(2, 'Nom complet requis'),
  accountType: z.enum(ACCOUNT_TYPES),
  shopName: z.string().optional(),
  commune: z.string().min(2, 'Commune requise'),
});

export const reportInputSchema = z.object({
  orderId: z.string().min(1),
  reporterId: z.string().min(1),
  category: z.string().min(3, 'Catégorie requise'),
  description: z.string().min(10, 'Décrivez le problème en au moins 10 caractères'),
  hasPhoto: z.boolean().optional(),
});
