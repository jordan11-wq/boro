import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

import { cn } from '../utils/cn';

export type ButtonVariant = 'primary' | 'dark' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-brand-400 to-brand-500 text-white shadow-cta hover:from-brand-500 hover:to-brand-600',
  dark: 'bg-ink-950 text-white hover:bg-ink-900',
  secondary: 'bg-surface-muted text-ink-950 border border-surface-border hover:bg-ink-100',
  outline: 'bg-surface text-ink-950 border border-ink-200 hover:bg-surface-muted',
  ghost: 'bg-transparent text-ink-700 hover:bg-surface-muted hover:text-ink-950',
  danger: 'bg-status-danger-bg text-status-danger-fg hover:bg-red-100',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[38px] px-3.5 text-sm rounded-xl',
  md: 'min-h-[44px] px-4 text-sm rounded-xl',
  lg: 'min-h-[50px] px-5 text-base rounded-pill',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'dark',
    size = 'md',
    leftIcon,
    rightIcon,
    className,
    type = 'button',
    children,
    ...rest
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...rest}
    >
      {leftIcon}
      <span>{children}</span>
      {rightIcon}
    </button>
  );
});
