'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import type { BidOut } from '@/lib/api/types';
import { formatAED, formatRelative } from '@/lib/format';
import { useServerNow } from '@/lib/realtime/clock';
import { cn } from '@/lib/utils';

export function BidFeed({ bids }: { bids: BidOut[] }) {
  const t = useTranslations('room');
  const locale = useLocale();
  const now = useServerNow();

  if (bids.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{t('noBidsYet')}</p>;
  }
  return (
    <ol className="grid gap-1.5" aria-live="polite" aria-label={t('feed')}>
      <AnimatePresence initial={false}>
        {bids.slice(0, 12).map((bid, index) => (
          <motion.li
            key={bid.id}
            layout
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className={cn(
              'flex items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm',
              index === 0 ? 'border-primary/40 bg-primary/5' : 'bg-transparent',
              bid.isYou && 'border-success/40 bg-success/5',
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                className={cn(
                  'grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-[11px] font-bold',
                  bid.isYou && 'bg-success text-black',
                )}
              >
                {bid.paddle}
              </span>
              <span className="truncate">
                {bid.isYou ? t('you') : t('bidder', { paddle: bid.paddle })}
                {bid.kind === 'proxy' && (
                  <span className="ms-1.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {t('auto')}
                  </span>
                )}
              </span>
            </span>
            <span className="flex shrink-0 items-baseline gap-2">
              <span className="figure text-base font-semibold">
                {formatAED(bid.amount, locale)}
              </span>
              {now > 0 && (
                <span className="text-[11px] text-muted-foreground">
                  {formatRelative(bid.at, now, locale)}
                </span>
              )}
            </span>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
