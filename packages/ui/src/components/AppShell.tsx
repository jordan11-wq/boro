import type { ReactNode } from 'react';

import { cn } from '../utils/cn';

export interface AppShellProps {
  header?: ReactNode;
  bottomBar?: ReactNode;
  children: ReactNode;
  maxWidthClassName?: string;
  className?: string;
}

/**
 * Gabarit responsive Web-first (large sur ordinateur, compact dès 360 × 640 px sur mobile).
 */
export function AppShell({
  header,
  bottomBar,
  children,
  maxWidthClassName = 'max-w-5xl',
  className,
}: AppShellProps) {
  return (
    <div className={cn('flex min-h-screen w-full flex-col bg-surface-muted text-ink-950', className)}>
      {header && (
        <header className="sticky top-0 z-20 border-b border-surface-border bg-surface/95 backdrop-blur">
          <div className={cn('mx-auto w-full px-4 py-3 sm:px-6', maxWidthClassName)}>{header}</div>
        </header>
      )}
      <main className={cn('mx-auto w-full flex-1 px-4 py-5 sm:px-6', maxWidthClassName)}>
        {children}
      </main>
      {bottomBar && (
        <footer className="sticky bottom-0 z-20 border-t border-surface-border bg-surface/95 backdrop-blur">
          <div className={cn('mx-auto w-full px-4 py-3 sm:px-6', maxWidthClassName)}>
            {bottomBar}
          </div>
        </footer>
      )}
    </div>
  );
}
