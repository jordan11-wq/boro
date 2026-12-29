import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cn } from '../utils/cn';

export type BigButtonVariant = 'primary' | 'dark' | 'secondary' | 'outline' | 'danger';

export interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BigButtonVariant;
  fullWidth?: boolean;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<BigButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-brand-400 to-brand-500 text-white shadow-cta hover:from-brand-500 hover:to-brand-600 active:scale-[0.99]',
  dark: 'bg-ink-950 text-white hover:bg-ink-900 active:scale-[0.99]',
  secondary:
    'bg-surface-muted text-ink-950 border border-surface-border hover:bg-ink-100 active:scale-[0.99]',
  outline:
    'bg-surface text-ink-950 border border-ink-200 hover:bg-surface-muted active:scale-[0.99]',
  danger: 'bg-status-danger-fg text-white hover:opacity-95 active:scale-[0.99]',
};

/**
 * Bouton mobile-first principal FastLivrô : hauteur minimale 56 px, texte >= 16 px,
 * silhouette pilule fidèle aux CTA des maquettes.
 */
export const BigButton = forwardRef<HTMLButtonElement, BigButtonProps>(function BigButton(
  {
    variant = 'primary',
    fullWidth = true,
    loading = false,
    leftIcon,
    rightIcon,
    className,
    disabled,
    type = 'button',
    children,
    ...rest
  },
  ref,
) {
  const isDisabled = Boolean(disabled || loading);

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={cn(
        'inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-pill px-6 py-3.5 text-base font-semibold leading-none transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        fullWidth ? 'w-full' : 'w-auto',
        VARIANT_CLASSES[variant],
        className,
      )}
      {...rest}
    >
      {loading ? (
        <span
          aria-hidden="true"
          className="h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
});
