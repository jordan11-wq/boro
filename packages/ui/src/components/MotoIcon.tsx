import type { SVGProps } from 'react';

export interface MotoIconProps extends SVGProps<SVGSVGElement> {
  size?: number | string;
}

/**
 * Icône moto de livraison FastLivrô (remplace les icônes de vélo partout dans l'interface).
 */
export function MotoIcon({ size, className, ...rest }: MotoIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...rest}
    >
      {/* Top-case colis à l'arrière */}
      <rect x="2.5" y="7" width="5.5" height="4.5" rx="1" />
      {/* Selle, réservoir et carénage moto */}
      <path d="M5 11.5h5.5l2.5-2.5h3.5l2 3.5" />
      {/* Guidon et phare */}
      <path d="M15 6.5h2.2l1.3 2.5" />
      {/* Fourche avant */}
      <path d="M16.5 9l2 6.5" />
      {/* Bloc moteur / pot */}
      <path d="M7.5 15.5h6.5l1.5-3" />
      {/* Roues moto */}
      <circle cx="6" cy="16.5" r="3" />
      <circle cx="18.5" cy="16.5" r="3" />
    </svg>
  );
}
