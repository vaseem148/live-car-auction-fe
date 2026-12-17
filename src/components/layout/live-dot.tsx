import { cn } from '@/lib/utils';

/** Pulsing indicator for anything happening right now. */
export function LiveDot({
  className,
  tone = 'live',
}: {
  className?: string;
  tone?: 'live' | 'success' | 'muted';
}) {
  const color =
    tone === 'live' ? 'bg-destructive' : tone === 'success' ? 'bg-success' : 'bg-muted-foreground';
  return (
    <span className={cn('relative inline-flex size-2', className)} aria-hidden>
      {tone !== 'muted' && (
        <span
          className={cn('absolute inline-flex size-full animate-live-ping rounded-full', color)}
        />
      )}
      <span className={cn('relative inline-flex size-2 rounded-full', color)} />
    </span>
  );
}
