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
  sm: { width: 32, height: 32 },
  md: { width: 40, height: 40 },
  lg: { width: 52, height: 52 },
};

const WORDMARK_CLASSES: Record<LogoSize, string> = {
  sm: 'text-lg',
  md: 'text-2xl',
  lg: 'text-3xl',
};

/**
 * Logo officiel FastLivrô (Proposition 1) :
 * - Cube colis isométrique minimaliste en vectoriel plat (orange corail + encre sombre + ruban turquoise)
 * - 2 traits de vitesse en découpe nette sur la face gauche
 * - Typographie géométrique moderne « FastLivrô » adaptée clair & sombre.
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

  const topOrange = resolvedTone === 'hero' ? '#FFFFFF' : '#F6642E';
  const leftOrange = resolvedTone === 'hero' ? '#FFE4D9' : '#F05A28';
  const rightFace = resolvedTone === 'light' ? '#0F172A' : resolvedTone === 'hero' ? '#0F172A' : '#1E293B';
  const tapeColor = resolvedTone === 'light' ? '#0D7D7C' : '#38BDF8';
  const speedNotchBg =
    resolvedTone === 'light'
      ? 'var(--surface, #FFFFFF)'
      : resolvedTone === 'hero'
        ? '#F05A28'
        : '#0B1220';

  return (
    <div
      className={cn(
        'inline-flex select-none',
        stacked ? 'flex-col items-center gap-1.5 text-center' : 'items-center gap-2.5',
        className,
      )}
      aria-label={subtitle ? `FastLivrô ${subtitle}` : 'FastLivrô'}
      {...rest}
    >
      <svg
        width={dims.width}
        height={dims.height}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Face supérieure du colis */}
        <polygon points="36,8 58,20 36,32 14,20" fill={topOrange} />

        {/* Face gauche du colis */}
        <polygon points="14,20 36,32 36,56 14,44" fill={leftOrange} />

        {/* Face droite (encre profonde) */}
        <polygon points="36,32 58,20 58,44 36,56" fill={rightFace} />

        {/* Ruban adhésif turquoise sur le dessus et rabattu sur le côté droit */}
        <polygon points="22,15.6 28.6,12 50.6,24 44,27.6" fill={tapeColor} />
        <polygon points="44,27.6 50.6,24 50.6,35 44,38.6" fill={tapeColor} />

        {/* 2 filets de vitesse dynamiques sur la gauche */}
        <path
          d="M5 27.5L23.5 36.8"
          stroke={leftOrange}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M14 31.8L25 37.3"
          stroke={speedNotchBg}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M9 36L19.5 41.2"
          stroke={leftOrange}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <path
          d="M14 38.5L21 42"
          stroke={speedNotchBg}
          strokeWidth="2.4"
          strokeLinecap="round"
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
              'font-extrabold tracking-[-0.03em] leading-none',
              WORDMARK_CLASSES[size],
            )}
            style={{
              color: resolvedTone === 'light' ? 'var(--text, #1B1512)' : '#FFFFFF',
            }}
          >
            FastLivrô
          </span>
          {subtitle && (
            <span
              className={cn(
                stacked
                  ? 'text-[10px] font-extrabold uppercase tracking-[0.22em] text-brand-500'
                  : 'rounded-pill px-2.5 py-0.5 text-xs font-semibold',
                !stacked &&
                  (resolvedTone === 'light'
                    ? 'border border-surface-border bg-surface-muted text-ink-700'
                    : 'border border-white/15 bg-white/10 text-brand-300'),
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
