import type { VehicleType } from '@boro/core';

import { cn } from '../utils/cn';

const VEHICLE_ALT: Record<VehicleType, string> = {
  moto: 'Moto de livraison FastLivrô',
  tricycle: 'Tricycle cargo FastLivrô',
  voiture: 'Voiture de livraison FastLivrô',
  bachee: 'Camionnette bâchée FastLivrô',
  fourgonnette: 'Fourgonnette de livraison FastLivrô',
  camion: 'Camion de livraison FastLivrô',
};

const VEHICLE_SRC: Record<VehicleType, string> = {
  moto: '/vehicles/moto.jpg',
  tricycle: '/vehicles/tricycle.jpg',
  voiture: '/vehicles/voiture.jpg',
  bachee: '/vehicles/bachee.jpg',
  fourgonnette: '/vehicles/fourgonnette.jpg',
  camion: '/vehicles/camion.jpg',
};

export interface VehicleIllustrationProps {
  type: VehicleType;
  className?: string;
}

/**
 * Visuels 3D studio compressés des 5 véhicules FastLivrô (servis en statique depuis /vehicles/*.jpg).
 */
export function VehicleIllustration({ type, className }: VehicleIllustrationProps) {
  const src = VEHICLE_SRC[type] ?? VEHICLE_SRC.camion;

  return (
    <img
      src={src}
      alt={VEHICLE_ALT[type] ?? 'Véhicule FastLivrô'}
      width={240}
      height={198}
      aria-hidden="true"
      draggable={false}
      loading="lazy"
      decoding="async"
      className={cn(
        'h-14 w-20 shrink-0 select-none object-contain mix-blend-multiply',
        className,
      )}
    />
  );
}
