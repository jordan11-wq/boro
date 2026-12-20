import { Check, Truck } from 'lucide-react';

import { cn } from '../utils/cn';

export type TimelineStepState = 'done' | 'current' | 'upcoming';

export interface TimelineStep {
  id: string;
  label: string;
  subtitle?: string;
  timestamp?: string;
  state: TimelineStepState;
}

export interface StatusTimelineProps {
  steps: readonly TimelineStep[];
  orientation?: 'vertical' | 'horizontal';
  className?: string;
}

/**
 * Frise des statuts :
 * - `vertical` : fidèle à la capture détail commande (pastilles noires cochées, orange en cours, cercle pointé à venir)
 * - `horizontal` : fidèle à la carte suivi mobile (ligne orange + pointillés)
 */
export function StatusTimeline({
  steps,
  orientation = 'vertical',
  className,
}: StatusTimelineProps) {
  if (orientation === 'horizontal') {
    return (
      <ol
        aria-label="Progression de la livraison"
        className={cn('flex items-start justify-between gap-2', className)}
      >
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          return (
            <li key={step.id} className="flex flex-1 flex-col items-center text-center">
              <div className="flex w-full items-center">
                <div
                  className={cn(
                    'h-[2px] flex-1',
                    index === 0
                      ? 'bg-transparent'
                      : step.state === 'upcoming'
                        ? 'border-t-2 border-dashed border-ink-200 bg-transparent'
                        : 'bg-brand-500',
                  )}
                />
                <div
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2',
                    step.state === 'done' && 'border-brand-500 bg-brand-500 text-white',
                    step.state === 'current' && 'border-brand-500 bg-brand-50 text-brand-500',
                    step.state === 'upcoming' && 'border-ink-200 bg-surface text-ink-400',
                  )}
                >
                  {step.state === 'done' ? (
                    <Check className="h-4 w-4" strokeWidth={2.5} />
                  ) : step.state === 'current' ? (
                    <Truck className="h-4 w-4" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-ink-200" />
                  )}
                </div>
                <div
                  className={cn(
                    'h-[2px] flex-1',
                    isLast
                      ? 'bg-transparent'
                      : step.state === 'done'
                        ? 'bg-brand-500'
                        : 'border-t-2 border-dashed border-ink-200 bg-transparent',
                  )}
                />
              </div>
              <span
                className={cn(
                  'mt-2 text-xs font-semibold leading-tight',
                  step.state === 'upcoming' ? 'text-ink-400' : 'text-ink-950',
                )}
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol aria-label="Historique de la course" className={cn('space-y-0', className)}>
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <li key={step.id} className="relative flex gap-3.5 pb-5 last:pb-0">
            {!isLast && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-[13px] top-7 bottom-0 w-[2px]',
                  step.state === 'done'
                    ? 'bg-ink-950'
                    : step.state === 'current'
                      ? 'border-l-2 border-dashed border-brand-400 bg-transparent'
                      : 'border-l-2 border-dashed border-ink-200 bg-transparent',
                )}
              />
            )}

            <div
              className={cn(
                'relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full',
                step.state === 'done' && 'bg-ink-950 text-white',
                step.state === 'current' && 'bg-brand-500 text-white shadow-cta',
                step.state === 'upcoming' && 'border-2 border-ink-950 bg-surface',
              )}
            >
              {step.state === 'done' && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
              {step.state === 'current' && <Truck className="h-3.5 w-3.5" />}
              {step.state === 'upcoming' && <span className="h-2 w-2 rounded-full bg-ink-950" />}
            </div>

            <div className="flex min-w-0 flex-1 items-start justify-between gap-3 pt-0.5">
              <div className="min-w-0">
                <p
                  className={cn(
                    'text-sm font-bold leading-snug',
                    step.state === 'upcoming' ? 'text-ink-500' : 'text-ink-950',
                  )}
                >
                  {step.label}
                </p>
                {step.subtitle && <p className="mt-0.5 text-xs text-ink-500">{step.subtitle}</p>}
              </div>
              {step.timestamp && (
                <span className="shrink-0 text-right text-xs font-medium text-ink-500 tabular-nums">
                  {step.timestamp}
                </span>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
