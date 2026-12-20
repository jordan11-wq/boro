import type { HTMLAttributes, ReactNode } from 'react';

import { cn } from '../utils/cn';

export interface BottomSheetProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  headerAction?: ReactNode;
}

/**
 * Feuille inférieure flottante blanche (fidèle à l'écran de suivi mobile).
 */
export function BottomSheet({
  title,
  headerAction,
  className,
  children,
  ...rest
}: BottomSheetProps) {
  return (
    <section
      className={cn(
        'w-full rounded-t-sheet border-t border-surface-border bg-surface px-5 pt-3 pb-6 shadow-sheet',
        className,
      )}
      {...rest}
    >
      <div aria-hidden="true" className="mx-auto mb-3.5 h-1.5 w-11 rounded-full bg-ink-200" />
      {(title || headerAction) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-extrabold tracking-tight text-ink-950">{title}</h2>}
          {headerAction}
        </div>
      )}
      {children}
    </section>
  );
}
