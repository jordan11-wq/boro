'use client';

import { forwardRef, type InputHTMLAttributes } from 'react';

import { cn } from '../utils/cn';

export interface PhoneInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  hint?: string;
}

/**
 * Champ téléphone Côte d'Ivoire (+225 + 10 chiffres), hauteur tactile >= 56 px.
 */
export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(function PhoneInput(
  {
    id = 'phone-input',
    label = 'Numéro de téléphone',
    error,
    hint = 'Format ivoirien à 10 chiffres (ex. 07 01 02 03 04)',
    className,
    placeholder = '07 01 02 03 04',
    ...rest
  },
  ref,
) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-semibold text-ink-950">
          {label}
        </label>
      )}
      <div
        className={cn(
          'flex min-h-[56px] items-center overflow-hidden rounded-2xl border bg-surface transition-colors',
          error
            ? 'border-status-danger-fg focus-within:ring-2 focus-within:ring-status-danger-fg/20'
            : 'border-surface-border focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20',
        )}
      >
        <span className="flex h-full items-center gap-1.5 border-r border-surface-border bg-surface-muted px-4 text-base font-bold text-ink-950 select-none">
          <span aria-hidden="true">🇨🇮</span>
          <span>+225</span>
        </span>
        <input
          ref={ref}
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder={placeholder}
          aria-invalid={Boolean(error) || undefined}
          className="h-full w-full bg-transparent px-4 py-3 text-base font-semibold tracking-wide text-ink-950 placeholder:font-normal placeholder:text-ink-400 focus:outline-none"
          {...rest}
        />
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-status-danger-fg">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-ink-500">{hint}</p>
      )}
    </div>
  );
});
