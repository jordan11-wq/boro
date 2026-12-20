import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TONES,
  type OrderStatus,
  type StatusTone,
} from '@boro/core';
import type { HTMLAttributes } from 'react';

import { cn } from '../utils/cn';

export interface StatusBadgeProps extends HTMLAttributes<HTMLSpanElement> {
  status?: OrderStatus;
  label?: string;
  tone?: StatusTone;
  showDot?: boolean;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'bg-status-success-bg text-status-success-fg',
  info: 'bg-status-info-bg text-status-info-fg',
  warning: 'bg-status-warning-bg text-status-warning-fg',
  danger: 'bg-status-danger-bg text-status-danger-fg',
};

const DOT_CLASSES: Record<StatusTone, string> = {
  success: 'bg-status-success-fg',
  info: 'bg-status-info-fg',
  warning: 'bg-status-warning-fg',
  danger: 'bg-status-danger-fg',
};

/**
 * Pilule de statut pastel avec point coloré, fidèle aux tableaux des maquettes parclgo.
 * Utilise automatiquement les libellés/couleurs uniques de @boro/core si `status` est passé.
 */
export function StatusBadge({
  status,
  label,
  tone,
  showDot = true,
  className,
  ...rest
}: StatusBadgeProps) {
  const resolvedTone: StatusTone = tone ?? (status ? ORDER_STATUS_TONES[status] : 'info');
  const resolvedLabel = label ?? (status ? ORDER_STATUS_LABELS[status] : '');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill px-3 py-1 text-xs font-semibold',
        TONE_CLASSES[resolvedTone],
        className,
      )}
      {...rest}
    >
      {showDot && <span aria-hidden="true" className={cn('h-1.5 w-1.5 rounded-full', DOT_CLASSES[resolvedTone])} />}
      <span>{resolvedLabel}</span>
    </span>
  );
}
