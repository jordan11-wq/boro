import { Camera, CheckCircle2 } from 'lucide-react';

import { cn } from '../utils/cn';

export interface PhotoCaptureProps {
  label: string;
  hint?: string;
  captured?: boolean;
  required?: boolean;
  onCapture?: () => void;
  className?: string;
}

/**
 * Composant UI de prise de photo (colis, remise, pièces livreur).
 * Le branchement caméra Capacitor sera effectué en Phase 5.
 */
export function PhotoCapture({
  label,
  hint = 'Photo prise en direct (≤ 300 Ko)',
  captured = false,
  required = false,
  onCapture,
  className,
}: PhotoCaptureProps) {
  return (
    <button
      type="button"
      onClick={onCapture}
      className={cn(
        'flex w-full items-center gap-3.5 rounded-card border-2 border-dashed p-4 text-left transition-colors',
        captured
          ? 'border-status-success-fg bg-status-success-bg/60'
          : 'border-ink-200 bg-surface hover:border-brand-400 hover:bg-brand-50/40',
        className,
      )}
    >
      <span
        className={cn(
          'flex h-12 w-12 shrink-0 items-center justify-center rounded-squircle',
          captured ? 'bg-status-success-fg text-white' : 'bg-ink-950 text-white',
        )}
      >
        {captured ? <CheckCircle2 className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-bold text-ink-950">
          <span>{label}</span>
          {required && (
            <span className="rounded-pill bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
              Obligatoire
            </span>
          )}
        </span>
        <span className="mt-0.5 block text-xs text-ink-500">
          {captured ? 'Photo enregistrée — appuyer pour reprendre' : hint}
        </span>
      </span>
    </button>
  );
}
