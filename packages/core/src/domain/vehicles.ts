/**
 * Définition unique des types de véhicules FastLivrô et de leurs capacités (seed de départ).
 * En production, la liste complète et les caractéristiques proviennent de `public.vehicle_types`.
 */
export const VEHICLE_TYPES = [
  'moto',
  'tricycle',
  'voiture',
  'bachee',
  'fourgonnette',
  'camion',
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export interface VehicleMeta {
  type: VehicleType;
  label: string;
  usage: string;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  maxWeightKg: number;
  maxDimensionsLabel: string;
  isHeavy: boolean;
  mvpActive: boolean;
  quoteOnly: boolean;
}

export const VEHICLE_META: Record<VehicleType, VehicleMeta> = {
  moto: {
    type: 'moto',
    label: 'Moto',
    usage: 'Petits colis, documents',
    lengthCm: 50,
    widthCm: 40,
    heightCm: 40,
    maxWeightKg: 20,
    maxDimensionsLabel: '50 × 40 × 40 cm',
    isHeavy: false,
    mvpActive: true,
    quoteOnly: false,
  },
  tricycle: {
    type: 'tricycle',
    label: 'Tricycle cargo',
    usage: 'Cartons, marchandises',
    lengthCm: 150,
    widthCm: 110,
    heightCm: 100,
    maxWeightKg: 300,
    maxDimensionsLabel: '150 × 110 × 100 cm',
    isHeavy: false,
    mvpActive: true,
    quoteOnly: false,
  },
  voiture: {
    type: 'voiture',
    label: 'Voiture',
    usage: 'Colis moyens, fragiles',
    lengthCm: 100,
    widthCm: 80,
    heightCm: 70,
    maxWeightKg: 100,
    maxDimensionsLabel: '100 × 80 × 70 cm',
    isHeavy: false,
    mvpActive: true,
    quoteOnly: false,
  },
  bachee: {
    type: 'bachee',
    label: 'Bâchée',
    usage: 'Meubles, électroménager',
    lengthCm: 250,
    widthCm: 160,
    heightCm: 150,
    maxWeightKg: 1500,
    maxDimensionsLabel: '250 × 160 × 150 cm',
    isHeavy: true,
    mvpActive: true,
    quoteOnly: false,
  },
  fourgonnette: {
    type: 'fourgonnette',
    label: 'Fourgonnette',
    usage: 'Gros volumes protégés',
    lengthCm: 300,
    widthCm: 175,
    heightCm: 180,
    maxWeightKg: 2000,
    maxDimensionsLabel: '300 × 175 × 180 cm',
    isHeavy: true,
    mvpActive: true,
    quoteOnly: false,
  },
  camion: {
    type: 'camion',
    label: 'Camion',
    usage: 'Déménagement, gros volumes',
    lengthCm: 500,
    widthCm: 220,
    heightCm: 220,
    maxWeightKg: 10000,
    maxDimensionsLabel: '500 × 220 × 220 cm',
    isHeavy: true,
    mvpActive: true,
    quoteOnly: false,
  },
};

export function isVehicleType(value: string): value is VehicleType {
  return (VEHICLE_TYPES as readonly string[]).includes(value);
}
