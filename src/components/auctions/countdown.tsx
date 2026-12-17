'use client';

import { useTranslations } from 'next-intl';
import { formatClock, splitDuration } from '@/lib/format';
import { useServerNow } from '@/lib/realtime/clock';
import { cn } from '@/lib/utils';

/** Server-synced countdown. Turns red in the anti-sniping window. */
export function Countdown({
  target,
  urgentSeconds = 60,
  className,
  showLabel = false,
  mode = 'ends',
}: {
  target: string | null | undefined;
  urgentSeconds?: number;
  className?: string;
  showLabel?: boolean;
  mode?: 'ends' | 'starts';
}) {
  const t = useTranslations('countdown');
  const now = useServerNow();
  if (!target) return null;
  if (!now) {
    return <span className={cn('figure tabular-nums opacity-0', className)}>00:00</span>;
  }
  const ms = Date.parse(target) - now;
  const { totalSeconds } = splitDuration(ms);
  const urgent = mode === 'ends' && totalSeconds <= urgentSeconds;
  if (ms <= 0) {
    return (
      <span className={cn('figure tabular-nums', className)}>
        {mode === 'ends' ? t('closing') : t('starting')}
      </span>
    );
  }
  return (
    <span
      className={cn('figure tabular-nums', urgent && 'animate-pulse text-destructive', className)}
      aria-label={`${mode === 'ends' ? t('endsIn') : t('startsIn')} ${formatClock(ms, t('day'))}`}
    >
      {showLabel && (
        <span className="me-1.5 font-sans text-[0.6em] font-medium tracking-wider text-muted-foreground uppercase">
          {mode === 'ends' ? t('endsIn') : t('startsIn')}
        </span>
      )}
      {formatClock(ms, t('day'))}
    </span>
  );
}
