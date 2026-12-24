import type { HTMLAttributes } from 'react';

import { cn } from '../utils/cn';

export type LogoSize = 'sm' | 'md' | 'lg';
export type LogoTone = 'light' | 'dark' | 'hero';

export interface LogoProps extends HTMLAttributes<HTMLDivElement> {
  size?: LogoSize;
  showWordmark?: boolean;
  subtitle?: string;
  inverted?: boolean;
  tone?: LogoTone;
  stacked?: boolean;
}

const ICON_DIMENSIONS: Record<LogoSize, { width: number; height: number }> = {
  sm: { width: 44, height: 32 },
  md: { width: 56, height: 40 },
  lg: { width: 74, height: 54 },
};

const WORDMARK_CLASSES: Record<LogoSize, string> = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-3xl',
};

/**
 * Logo officiel Nomax — moto de livraison réaliste en vectoriel 2D plat (zéro 3D) :
 * - Vraie moto de livraison (phare, guidon, réservoir, moteur, pot, vraies roues)
 * - Livreur avec casque intégral + top-case colis orange à l'arrière + filets de vitesse
 * - Typographie italique grasse « NOMAX »
 */
export function Logo({
  size = 'md',
  showWordmark = true,
  subtitle,
  inverted = false,
  tone,
  stacked = false,
  className,
  ...rest
}: LogoProps) {
  const resolvedTone: LogoTone = tone ?? (inverted ? 'dark' : 'light');
  const dims = ICON_DIMENSIONS[size];

  const primaryColor = resolvedTone === 'light' ? '#1B2A4E' : '#FFFFFF';
  const accentColor = resolvedTone === 'hero' ? '#FFFFFF' : '#F2541B';
  const rimColor = resolvedTone === 'hero' ? '#FFFFFF' : '#F2541B';
  const cutoutColor =
    resolvedTone === 'light' ? '#FFFFFF' : resolvedTone === 'hero' ? '#F2541B' : '#141822';

  return (
    <div
      className={cn(
        'inline-flex select-none',
        stacked ? 'flex-col items-center gap-1.5 text-center' : 'items-center gap-2.5',
        className,
      )}
      aria-label={subtitle ? `Nomax ${subtitle}` : 'Nomax'}
      {...rest}
    >
      <svg
        width={dims.width}
        height={dims.height}
        viewBox="0 0 88 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Filets de vitesse derrière le top-case */}
        <path
          d="M3 22H10.5M1 26H9.5M4 30H10.5"
          stroke={accentColor}
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Top-case colis à l'arrière de la moto */}
        <g transform="translate(20.5 24) rotate(-8)">
          <rect
            x="-8.5"
            y="-7.5"
            width="17"
            height="14.5"
            rx="2.2"
            fill={accentColor}
            stroke={primaryColor}
            strokeWidth="1.6"
          />
          <path d="M-8.2 -2.6H8.2" stroke={cutoutColor} strokeWidth="1.8" />
        </g>

        {/* Porte-bagages + carénage arrière + bavette */}
        <path
          d="M14 33.5L27 34.5L38 40L29 41.2L15 37.2Z"
          fill={accentColor}
          stroke={primaryColor}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 38L13 45.5"
          stroke={primaryColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Roue arrière réaliste (pneu + jante + moyeu) */}
        <circle cx="25.5" cy="50" r="10.2" stroke={primaryColor} strokeWidth="3.6" />
        <circle cx="25.5" cy="50" r="6.4" stroke={rimColor} strokeWidth="2.2" />
        <circle cx="25.5" cy="50" r="2.2" fill={primaryColor} />
        <path
          d="M25.5 43.8V47.8M20.2 53L23.5 51.1M30.8 53L27.5 51.1"
          stroke={rimColor}
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Roue avant réaliste (pneu + jante + moyeu) */}
        <circle cx="69.5" cy="50" r="10.2" stroke={primaryColor} strokeWidth="3.6" />
        <circle cx="69.5" cy="50" r="6.4" stroke={rimColor} strokeWidth="2.2" />
        <circle cx="69.5" cy="50" r="2.2" fill={primaryColor} />
        <path
          d="M69.5 43.8V47.8M64.2 53L67.5 51.1M74.8 53L71.5 51.1"
          stroke={rimColor}
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Amortisseur arrière & cadre inférieur + bloc moteur */}
        <path
          d="M32 39.5L28 48.5"
          stroke={primaryColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M35 45.5H56.5C58 45.5 59.5 43.5 60 40.5L56.5 35H43L37 41.5Z"
          fill={cutoutColor}
          stroke={primaryColor}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
        <path
          d="M47 38.5H55M46.5 41.5H54.5"
          stroke={primaryColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle cx="48.5" cy="48.5" r="3.4" fill={cutoutColor} stroke={primaryColor} strokeWidth="2" />

        {/* Pot d'échappement réaliste */}
        <path
          d="M42.5 51.5L25.5 45.2"
          stroke={primaryColor}
          strokeWidth="4.6"
          strokeLinecap="round"
        />
        <path
          d="M41.5 51L27 45.8"
          stroke={cutoutColor}
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Réservoir sculpté + carénage latéral */}
        <path
          d="M43 34.5C45 29.2 51 27.5 57.5 29.5L63.5 36.2L57.5 39.2L44.5 37.5Z"
          fill={accentColor}
          stroke={primaryColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Garde-boue avant + fourche télescopique */}
        <path
          d="M60.5 41.5C63.5 37.2 71.5 36.5 76.5 40.2"
          stroke={accentColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M60.2 25.5L69.5 50"
          stroke={primaryColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M60.2 25.5L69.5 50"
          stroke={cutoutColor}
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Phare avant + saute-vent + rétroviseur */}
        <path
          d="M62 24.5L68 27.2L67 33L61.5 31.2Z"
          fill={accentColor}
          stroke={primaryColor}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M66.2 27.6L67.6 31.8"
          stroke={cutoutColor}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M58.5 24.8L57.5 19.2"
          stroke={primaryColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <ellipse cx="57" cy="18.2" rx="2.3" ry="1.5" fill={primaryColor} />

        {/* Casque intégral du livreur */}
        <circle cx="46.5" cy="11.5" r="6.3" fill={primaryColor} />
        <path
          d="M48 9.2H52.5C52.6 10.6 52.3 12 51.6 13.1H48.6L48 9.2Z"
          fill={cutoutColor}
        />

        {/* Blouson, bras sur le guidon et jambe sur le repose-pied */}
        <path
          d="M41.5 18.8C36.8 19.8 33.8 25.2 33.8 32.5L44.2 33.2L46.8 23.2L41.5 18.8Z"
          fill={primaryColor}
        />
        <path
          d="M44.5 21.8L50.8 26.2L59.2 25.8"
          stroke={primaryColor}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M36 33.5L47.5 37.8L44 48.5L48.5 49.5"
          stroke={primaryColor}
          strokeWidth="4.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M36 33.5L47.5 37.8L44 48.5"
          stroke={cutoutColor}
          strokeWidth="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.45"
        />
      </svg>

      {showWordmark && (
        <div
          className={cn(
            stacked ? 'flex flex-col items-center gap-0.5' : 'flex items-baseline gap-2',
          )}
        >
          <span
            className={cn(
              'font-extrabold uppercase italic tracking-[-0.02em] leading-none',
              resolvedTone === 'light' ? 'text-[#1B2A4E]' : 'text-white',
              WORDMARK_CLASSES[size],
            )}
          >
            Nomax
          </span>
          {subtitle && (
            <span
              className={cn(
                stacked
                  ? 'text-[10px] font-extrabold uppercase italic tracking-[0.26em] text-brand-500'
                  : 'rounded-pill px-2.5 py-0.5 text-xs font-semibold',
                !stacked &&
                  (resolvedTone === 'light'
                    ? 'bg-surface-muted text-ink-700 border border-surface-border'
                    : 'bg-white/10 text-brand-300 border border-white/15'),
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
