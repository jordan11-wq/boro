import type { VehicleType } from '@boro/core';

import { cn } from '../utils/cn';
import { VEHICLE_IMAGE_DATA_URIS } from './vehicleAssets';

const VEHICLE_ALT: Record<VehicleType, string> = {
  moto: 'Moto de livraison Nomax',
  tricycle: 'Tricycle cargo Nomax',
  voiture: 'Voiture de livraison Nomax',
  bachee: 'Camionnette bâchée Nomax',
  camion: 'Camion de livraison Nomax',
};

export interface VehicleIllustrationProps {
  type: VehicleType;
  className?: string;
}

/**
 * Visuels 3D studio des 5 véhicules Nomax (moto, tricycle, voiture, bâchée, camion).
 */
export function VehicleIllustration({ type, className }: VehicleIllustrationProps) {
  const src = VEHICLE_IMAGE_DATA_URIS[type] ?? VEHICLE_IMAGE_DATA_URIS.camion;

  return (
    <img
      src={src}
      alt={VEHICLE_ALT[type] ?? 'Véhicule Nomax'}
      aria-hidden="true"
      draggable={false}
      loading="eager"
      decoding="async"
      className={cn(
        'h-14 w-20 shrink-0 select-none object-contain mix-blend-multiply',
        className,
      )}
    />
  );
}
