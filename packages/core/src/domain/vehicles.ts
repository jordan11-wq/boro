/**
 * Définition unique des types de véhicules Nomax et de leurs capacités.
 */
export const VEHICLE_TYPES = ['moto', 'tricycle', 'voiture', 'bachee', 'camion'] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export interface VehicleMeta {
  type: VehicleType;
  label: string;
  usage: string;
  maxWeightKg: number;
  maxDimensionsLabel: string;
  mvpActive: boolean;
  quoteOnly: boolean;
}

export const VEHICLE_META: Record<VehicleType, VehicleMeta> = {
  moto: {
    type: 'moto',
    label: 'Moto',
    usage: 'Documents, vêtements, petits colis',
    maxWeightKg: 20,
    maxDimensionsLabel: 'Sac 50 × 40 × 40 cm',
    mvpActive: true,
    quoteOnly: false,
  },
  tricycle: {
    type: 'tricycle',
    label: 'Tricycle',
    usage: 'Sacs de riz, cartons, marché',
    maxWeightKg: 300,
    maxDimensionsLabel: 'Benne 150 × 110 × 100 cm',
    mvpActive: false,
    quoteOnly: false,
  },
  voiture: {
    type: 'voiture',
    label: 'Voiture',
    usage: 'Colis fragiles, cartons, gâteaux',
    maxWeightKg: 100,
    maxDimensionsLabel: 'Coffre 100 × 80 × 70 cm',
    mvpActive: false,
    quoteOnly: false,
  },
  bachee: {
    type: 'bachee',
    label: 'Bâchée',
    usage: 'Petit déménagement, électroménager',
    maxWeightKg: 1500,
    maxDimensionsLabel: 'Plateau 250 × 160 × 150 cm',
    mvpActive: false,
    quoteOnly: false,
  },
  camion: {
    type: 'camion',
    label: 'Camion',
    usage: 'Déménagement, matériaux lourds',
    maxWeightKg: 10000,
    maxDimensionsLabel: 'Sur devis (5 à 10 t)',
    mvpActive: false,
    quoteOnly: true,
  },
};

export function isVehicleType(value: string): value is VehicleType {
  return (VEHICLE_TYPES as readonly string[]).includes(value);
}
