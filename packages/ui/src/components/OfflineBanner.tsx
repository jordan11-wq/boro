import { WifiOff } from 'lucide-react';

import { cn } from '../utils/cn';

export interface OfflineBannerProps {
  message?: string;
  className?: string;
}

export function OfflineBanner({
  message = 'Hors connexion — vos actions seront envoyées dès le retour du réseau.',
  className,
}: OfflineBannerProps) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-center gap-2.5 rounded-2xl bg-ink-950 px-4 py-3 text-sm font-medium text-white',
        className,
      )}
    >
      <WifiOff className="h-4 w-4 shrink-0 text-brand-400" />
      <span>{message}</span>
    </div>
  );
}
