import { cn } from '../utils/cn';

export interface CountdownProps {
  seconds: number;
  totalSeconds: number;
  size?: number;
  label?: string;
  className?: string;
}

/**
 * Compte à rebours circulaire (ex. 20 s pour une proposition de course livreur).
 */
export function Countdown({
  seconds,
  totalSeconds,
  size = 84,
  label = 'secondes restantes',
  className,
}: CountdownProps) {
  const safeTotal = Math.max(1, totalSeconds);
  const clamped = Math.max(0, Math.min(seconds, safeTotal));
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = clamped / safeTotal;
  const strokeDashoffset = circumference * (1 - progress);
  const isUrgent = clamped <= 5;

  return (
    <div
      role="timer"
      aria-label={`${clamped} ${label}`}
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#ECECEF"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isUrgent ? '#DC2626' : '#F2541B'}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-300"
        />
      </svg>
      <span
        className={cn(
          'absolute text-2xl font-extrabold tabular-nums',
          isUrgent ? 'text-status-danger-fg' : 'text-ink-950',
        )}
      >
        {clamped}s
      </span>
    </div>
  );
}
