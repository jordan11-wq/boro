import { formatFcfa } from '@boro/core';
import type { HTMLAttributes } from 'react';

import { cn } from '../utils/cn';

export type PriceTagSize = 'sm' | 'md' | 'lg' | 'xl';

export interface PriceTagProps extends HTMLAttributes<HTMLSpanElement> {
  amountFcfa: number;
  size?: PriceTagSize;
  showSign?: boolean;
  withCurrency?: boolean;
  accent?: boolean;
}

const SIZE_CLASSES: Record<PriceTagSize, string> = {
  sm: 'text-sm font-semibold',
  md: 'text-base font-bold',
  lg: 'text-xl font-extrabold',
  xl: 'text-3xl font-extrabold tracking-tight',
};

export function PriceTag({
  amountFcfa,
  size = 'md',
  showSign = false,
  withCurrency = true,
  accent = false,
  className,
  ...rest
}: PriceTagProps) {
  return (
    <span
      className={cn(
        'inline-block whitespace-nowrap tabular-nums',
        accent ? 'text-brand-500' : 'text-ink-950',
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {formatFcfa(amountFcfa, { showSign, withCurrency })}
    </span>
  );
}
