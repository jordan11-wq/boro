'use client';

import { Star } from 'lucide-react';
import { useState } from 'react';

import { cn } from '../utils/cn';

export interface StarRatingProps {
  value?: number;
  max?: number;
  readOnly?: boolean;
  onChange?: (rating: number) => void;
  variant?: 'stars' | 'pill';
  className?: string;
}

/**
 * Notation 1–5 étoiles :
 * - `stars` : étoiles interactives (écran fin de course) ou lecture seule
 * - `pill` : pastille noire `★ 4.9` fidèle à la capture mobile
 */
export function StarRating({
  value = 5,
  max = 5,
  readOnly = false,
  onChange,
  variant = 'stars',
  className,
}: StarRatingProps) {
  const [internalRating, setInternalRating] = useState(value);
  const current = onChange || readOnly ? value : internalRating;

  if (variant === 'pill') {
    return (
      <span
        aria-label={`Note ${current.toFixed(1)} sur ${max}`}
        className={cn(
          'inline-flex items-center gap-1 rounded-pill bg-ink-950 px-2.5 py-1 text-xs font-bold text-white tabular-nums',
          className,
        )}
      >
        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
        <span>{current.toFixed(1)}</span>
      </span>
    );
  }

  const handleSelect = (next: number) => {
    if (readOnly) return;
    if (!onChange) {
      setInternalRating(next);
    }
    onChange?.(next);
  };

  return (
    <div
      role="radiogroup"
      aria-label="Note de la course"
      className={cn('inline-flex items-center gap-1.5', className)}
    >
      {Array.from({ length: max }, (_, idx) => {
        const starValue = idx + 1;
        const filled = starValue <= Math.round(current);
        return (
          <button
            key={starValue}
            type="button"
            disabled={readOnly}
            aria-label={`${starValue} étoile${starValue > 1 ? 's' : ''}`}
            aria-checked={Math.round(current) === starValue}
            role="radio"
            onClick={() => handleSelect(starValue)}
            className={cn(
              'flex h-11 w-11 items-center justify-center rounded-full transition-transform',
              !readOnly && 'hover:scale-110 active:scale-95',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
            )}
          >
            <Star
              className={cn(
                'h-7 w-7 transition-colors',
                filled ? 'fill-brand-500 text-brand-500' : 'fill-transparent text-ink-200',
              )}
            />
          </button>
        );
      })}
    </div>
  );
}
