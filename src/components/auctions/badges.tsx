import { useTranslations } from 'next-intl';
import { LiveDot } from '@/components/layout/live-dot';
import { Badge } from '@/components/ui/badge';
import type { AuctionStatus, Outcome, ReserveState } from '@/lib/api/types';
import { cn } from '@/lib/utils';

export function StatusPill({
  status,
  outcome,
  className,
}: {
  status: AuctionStatus;
  outcome?: Outcome | null;
  className?: string;
}) {
  const t = useTranslations('status');
  const to = useTranslations('outcome');
  if (status === 'live') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full bg-destructive px-2.5 py-1 text-[11px] font-bold tracking-widest text-white uppercase',
          className,
        )}
      >
        <LiveDot tone="muted" className="[&>span]:bg-white" />
        {t('live')}
      </span>
    );
  }
  const label = (status === 'ended' || status === 'settled') && outcome ? to(outcome) : t(status);
  const tone =
    outcome === 'sold'
      ? 'bg-success text-black'
      : status === 'scheduled'
        ? 'bg-primary text-primary-foreground'
        : 'bg-secondary text-foreground';
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-bold tracking-widest uppercase',
        tone,
        className,
      )}
    >
      {label}
    </span>
  );
}

export function ReserveBadge({ state }: { state: ReserveState }) {
  const t = useTranslations('reserve');
  return (
    <Badge
      variant={state === 'met' ? 'success' : state === 'not_met' ? 'warning' : 'secondary'}
      className="gap-1"
    >
      {t(state)}
    </Badge>
  );
}
