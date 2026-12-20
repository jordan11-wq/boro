'use client';

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react';

import { cn } from '../utils/cn';

export interface OtpInputProps {
  length?: 4 | 6;
  value?: string;
  onChange?: (code: string) => void;
  label?: string;
  error?: string;
  className?: string;
}

/**
 * Saisie de code OTP (6 chiffres connexion SMS, ou 4 chiffres preuve de livraison).
 */
export function OtpInput({
  length = 6,
  value,
  onChange,
  label = 'Code de vérification',
  error,
  className,
}: OtpInputProps) {
  const [internalValue, setInternalValue] = useState('');
  const currentValue = value !== undefined ? value : internalValue;
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  const digits = Array.from({ length }, (_, idx) => currentValue[idx] ?? '');

  const updateCode = (next: string) => {
    const sanitized = next.replace(/\D/g, '').slice(0, length);
    if (value === undefined) {
      setInternalValue(sanitized);
    }
    onChange?.(sanitized);
  };

  const handleDigitChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (!clean) {
      const nextDigits = [...digits];
      nextDigits[index] = '';
      updateCode(nextDigits.join(''));
      return;
    }

    const nextDigits = [...digits];
    const chars = clean.split('');
    for (let offset = 0; offset < chars.length && index + offset < length; offset += 1) {
      nextDigits[index + offset] = chars[offset] ?? '';
    }
    updateCode(nextDigits.join(''));

    const nextFocus = Math.min(index + chars.length, length - 1);
    inputsRef.current[nextFocus]?.focus();
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    updateCode(pasted);
    const focusIndex = Math.min(pasted.length, length - 1);
    inputsRef.current[focusIndex]?.focus();
  };

  return (
    <div className={cn('space-y-2', className)}>
      {label && <p className="text-sm font-semibold text-ink-950">{label}</p>}
      <div className="flex items-center justify-between gap-2">
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(el) => {
              inputsRef.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={digit}
            aria-label={`Chiffre ${index + 1} sur ${length}`}
            onChange={(e) => handleDigitChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            className={cn(
              'h-14 w-full max-w-[56px] rounded-2xl border bg-surface text-center text-2xl font-extrabold text-ink-950 tabular-nums transition-all',
              'focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/25',
              error ? 'border-status-danger-fg' : 'border-surface-border',
            )}
          />
        ))}
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-status-danger-fg">
          {error}
        </p>
      )}
    </div>
  );
}
