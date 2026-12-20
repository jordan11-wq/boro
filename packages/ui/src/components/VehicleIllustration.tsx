import type { VehicleType } from '@boro/core';

import { cn } from '../utils/cn';

export interface VehicleIllustrationProps {
  type: VehicleType;
  className?: string;
}

/**
 * Illustrations vectorielles propres et reconnaissables pour les 5 véhicules Bôrô.
 */
export function VehicleIllustration({ type, className }: VehicleIllustrationProps) {
  const baseClass = cn('h-12 w-16 shrink-0', className);

  if (type === 'moto') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={baseClass} aria-hidden="true">
        <ellipse cx="40" cy="49" rx="28" ry="4" fill="#0E0E10" fillOpacity="0.08" />
        {/* Caisse livraison orange arrière */}
        <rect x="13" y="13" width="18" height="15" rx="3.5" fill="#F2541B" />
        <path d="M13 18H31" stroke="#FF9E70" strokeWidth="2" />
        <rect x="18" y="20" width="8" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.85" />
        {/* Cadre et réservoir */}
        <path d="M24 34L38 25H50L58 38" stroke="#0E0E10" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M34 25C36 21 44 21 47 25H34Z" fill="#F2541B" />
        {/* Guidon et phare */}
        <path d="M49 24L53 16H59" stroke="#0E0E10" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="57" cy="21" r="2.8" fill="#FF6B2C" />
        {/* Roues */}
        <circle cx="22" cy="40" r="8.5" fill="#0E0E10" />
        <circle cx="22" cy="40" r="4" fill="#FFFFFF" />
        <circle cx="58" cy="40" r="8.5" fill="#0E0E10" />
        <circle cx="58" cy="40" r="4" fill="#FFFFFF" />
      </svg>
    );
  }

  if (type === 'tricycle') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={baseClass} aria-hidden="true">
        <ellipse cx="40" cy="49" rx="30" ry="4" fill="#0E0E10" fillOpacity="0.08" />
        {/* Benne cargo blanche & orange */}
        <rect x="10" y="13" width="32" height="22" rx="4" fill="#FFFFFF" stroke="#0E0E10" strokeWidth="2.4" />
        <rect x="10" y="28" width="32" height="7" rx="2" fill="#F2541B" />
        {/* Poste avant */}
        <path d="M42 35H57L52 21H45" stroke="#0E0E10" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M52 21L56 17H60" stroke="#F2541B" strokeWidth="3" strokeLinecap="round" />
        {/* Roues */}
        <circle cx="20" cy="41" r="7.5" fill="#0E0E10" />
        <circle cx="20" cy="41" r="3.5" fill="#FFFFFF" />
        <circle cx="34" cy="41" r="7.5" fill="#3F3F46" />
        <circle cx="34" cy="41" r="3.5" fill="#FFFFFF" />
        <circle cx="59" cy="41" r="7.5" fill="#0E0E10" />
        <circle cx="59" cy="41" r="3.5" fill="#FFFFFF" />
      </svg>
    );
  }

  if (type === 'voiture') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={baseClass} aria-hidden="true">
        <ellipse cx="40" cy="49" rx="31" ry="4" fill="#0E0E10" fillOpacity="0.08" />
        {/* Carrosserie */}
        <path
          d="M12 36V29C12 27 13.5 25.5 15.5 25L22 17C23.5 15.2 25.8 14 28.2 14H48.5C51.2 14 53.6 15.4 55 17.6L61 25H66C68.2 25 70 26.8 70 29V36C70 37.7 68.7 39 67 39H15C13.3 39 12 37.7 12 36Z"
          fill="#FFFFFF"
          stroke="#0E0E10"
          strokeWidth="2.4"
        />
        {/* Vitres */}
        <path d="M25 24L29 17.5H40V24H25Z" fill="#E5E7EB" />
        <path d="M43 17.5H50.5L55 24H43V17.5Z" fill="#E5E7EB" />
        {/* Bande signature orange */}
        <rect x="13.5" y="30" width="55" height="3.2" rx="1.6" fill="#F2541B" />
        {/* Roues */}
        <circle cx="24" cy="40" r="7.5" fill="#0E0E10" />
        <circle cx="24" cy="40" r="3.5" fill="#FFFFFF" />
        <circle cx="57" cy="40" r="7.5" fill="#0E0E10" />
        <circle cx="57" cy="40" r="3.5" fill="#FFFFFF" />
      </svg>
    );
  }

  if (type === 'bachee') {
    return (
      <svg viewBox="0 0 80 56" fill="none" className={baseClass} aria-hidden="true">
        <ellipse cx="40" cy="49" rx="32" ry="4" fill="#0E0E10" fillOpacity="0.08" />
        {/* Bâche cargo */}
        <rect x="9" y="12" width="38" height="25" rx="4" fill="#FFF4EE" stroke="#F2541B" strokeWidth="2.4" />
        <path d="M21 12V37M34 12V37" stroke="#FFC6A8" strokeWidth="1.8" />
        {/* Cabine */}
        <path d="M47 19H60L68 27V37H47V19Z" fill="#FFFFFF" stroke="#0E0E10" strokeWidth="2.4" strokeLinejoin="round" />
        <path d="M51 22H58.5L63.5 27H51V22Z" fill="#E5E7EB" />
        {/* Roues */}
        <circle cx="22" cy="40" r="7.5" fill="#0E0E10" />
        <circle cx="22" cy="40" r="3.5" fill="#FFFFFF" />
        <circle cx="58" cy="40" r="7.5" fill="#0E0E10" />
        <circle cx="58" cy="40" r="3.5" fill="#FFFFFF" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 56" fill="none" className={baseClass} aria-hidden="true">
      <ellipse cx="40" cy="49" rx="33" ry="4" fill="#0E0E10" fillOpacity="0.08" />
      {/* Remorque camion */}
      <rect x="7" y="10" width="44" height="27" rx="3.5" fill="#0E0E10" />
      <rect x="13" y="17" width="18" height="4" rx="2" fill="#F2541B" />
      <rect x="13" y="24" width="12" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.6" />
      {/* Cabine */}
      <path d="M51 18H64L71 26V37H51V18Z" fill="#FFFFFF" stroke="#0E0E10" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M55 21H62.5L67 26H55V21Z" fill="#E5E7EB" />
      <circle cx="19" cy="40" r="7" fill="#0E0E10" />
      <circle cx="19" cy="40" r="3" fill="#FFFFFF" />
      <circle cx="35" cy="40" r="7" fill="#0E0E10" />
      <circle cx="35" cy="40" r="3" fill="#FFFFFF" />
      <circle cx="61" cy="40" r="7" fill="#0E0E10" />
      <circle cx="61" cy="40" r="3" fill="#FFFFFF" />
    </svg>
  );
}
