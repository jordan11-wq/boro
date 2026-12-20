'use client';

import type { ReactNode } from 'react';

/**
 * Primitives UI légères 100 % CSS GPU (zéro surcoût JS, rendu instantané sur Android & Web).
 */
export function FadeInView({
  children,
  className,
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

export function AnimatedCounter({
  target,
  prefix = '',
  suffix = '',
  className,
}: {
  target: number;
  prefix?: string;
  suffix?: string;
  durationMs?: number;
  className?: string;
}) {
  const formatted = new Intl.NumberFormat('fr-FR').format(target).replace(/\u202f|\u00a0/g, ' ');

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

export function SpringToggle({
  checked,
  onChange,
  label,
  description,
  badge,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  description?: string;
  badge?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onChange}
      className={
        checked
          ? 'flex w-full items-center justify-between gap-3 rounded-2xl border border-brand-300 bg-brand-50/70 px-4 py-3 text-left transition-colors duration-150'
          : 'flex w-full items-center justify-between gap-3 rounded-2xl border border-surface-border bg-surface px-4 py-3 text-left transition-colors duration-150 hover:border-ink-200 hover:bg-surface-subtle'
      }
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-ink-950">{label}</span>
          {badge && (
            <span className="rounded-pill bg-ink-950/5 px-2 py-0.5 font-mono text-[11px] font-bold text-brand-600">
              {badge}
            </span>
          )}
        </div>
        {description && <p className="mt-0.5 text-xs text-ink-500">{description}</p>}
      </div>

      <span
        className={
          checked
            ? 'relative flex h-7 w-12 shrink-0 items-center rounded-full bg-brand-500 p-1 shadow-inner transition-colors duration-150'
            : 'relative flex h-7 w-12 shrink-0 items-center rounded-full bg-ink-200 p-1 transition-colors duration-150'
        }
      >
        <span
          className={
            checked
              ? 'h-5 w-5 translate-x-5 rounded-full bg-white shadow-card transition-transform duration-150 ease-out'
              : 'h-5 w-5 translate-x-0 rounded-full bg-white shadow-card transition-transform duration-150 ease-out'
          }
        />
      </span>
    </button>
  );
}

export function OrderCardSkeleton() {
  return (
    <div className="space-y-4 rounded-2xl border border-surface-border bg-surface p-6 shadow-card">
      <div className="flex items-center justify-between">
        <div className="boro-skeleton h-4 w-24 rounded-lg" />
        <div className="boro-skeleton h-6 w-20 rounded-pill" />
      </div>
      <div className="boro-skeleton h-5 w-3/4 rounded-lg" />
      <div className="boro-skeleton h-4 w-1/2 rounded-lg" />
      <div className="flex items-center justify-between border-t border-surface-border pt-4">
        <div className="boro-skeleton h-3.5 w-28 rounded-lg" />
        <div className="boro-skeleton h-5 w-24 rounded-lg" />
      </div>
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[440px_1fr]">
      <div className="space-y-4 rounded-2xl border border-surface-border bg-surface p-6">
        <div className="boro-skeleton h-7 w-40 rounded-lg" />
        <div className="boro-skeleton h-20 w-full rounded-2xl" />
        <div className="boro-skeleton h-28 w-full rounded-2xl" />
        <div className="boro-skeleton h-14 w-full rounded-2xl" />
      </div>
      <div className="boro-skeleton min-h-[420px] w-full rounded-2xl" />
    </div>
  );
}
