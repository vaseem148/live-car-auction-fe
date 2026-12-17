'use client';

import { InfoIcon, SparklesIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { Tooltip } from '@/components/ui/tooltip';
import type { PriceEstimate } from '@/lib/api/types';
import { formatAED } from '@/lib/format';
import { useFactorLabel } from './factor-label';
import { cn } from '@/lib/utils';

/** Where a price sits relative to the model's P10-P90 band. */
export function priceZone(price: number, estimate: PriceEstimate): 'below' | 'fair' | 'above' {
  if (price < estimate.p10) return 'below';
  if (price > estimate.p90) return 'above';
  return 'fair';
}

export function FairPriceMeter({
  estimate,
  price,
  compact = false,
}: {
  estimate: PriceEstimate;
  price: number | null;
  compact?: boolean;
}) {
  const t = useTranslations('meter');
  const factorLabel = useFactorLabel();
  const locale = useLocale();
  const low = estimate.p10 * 0.8;
  const high = estimate.p90 * 1.15;
  const pos = (value: number) => Math.min(100, Math.max(0, ((value - low) / (high - low)) * 100));
  const zone = price === null ? null : priceZone(price, estimate);

  return (
    <div className="grid gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          <SparklesIcon className="size-3.5 text-primary" />
          {t('title')}
          <Tooltip content={t('help')}>
            <button type="button" aria-label={t('helpLabel')} className="cursor-help">
              <InfoIcon className="size-3.5" />
            </button>
          </Tooltip>
        </p>
        {zone && (
          <span
            className={cn(
              'rounded-full px-2 py-0.5 text-[11px] font-semibold',
              zone === 'below' && 'bg-success/15 text-success',
              zone === 'fair' && 'bg-primary/15 text-primary',
              zone === 'above' && 'bg-warning/15 text-warning',
            )}
          >
            {t(`zone.${zone}`)}
          </span>
        )}
      </div>
      <div className="relative h-9" dir="ltr">
        <div className="absolute inset-x-0 top-3 h-3 rounded-full bg-secondary" />
        <div
          className="absolute top-3 h-3 rounded-full bg-gradient-to-r from-success/70 via-primary/80 to-warning/70"
          style={{
            left: `${pos(estimate.p10)}%`,
            width: `${pos(estimate.p90) - pos(estimate.p10)}%`,
          }}
        />
        <div
          className="absolute top-1.5 h-6 w-0.5 rounded bg-foreground/80"
          style={{ left: `${pos(estimate.p50)}%` }}
          aria-hidden
        />
        {price !== null && (
          <motion.div
            className="absolute top-0 -ms-2 grid size-4 place-items-center"
            initial={false}
            animate={{ left: `${pos(price)}%` }}
            transition={{ type: 'spring', stiffness: 220, damping: 26 }}
            aria-hidden
          >
            <span className="size-3 rotate-45 rounded-[3px] border-2 border-background bg-foreground shadow" />
          </motion.div>
        )}
      </div>
      <div className="grid grid-cols-3 text-xs" dir="ltr">
        <span className="text-start text-muted-foreground">
          P10{' '}
          <b className="block text-sm text-foreground">
            {formatAED(estimate.p10, locale, { compact: true })}
          </b>
        </span>
        <span className="text-center text-muted-foreground">
          P50{' '}
          <b className="block text-sm text-foreground">
            {formatAED(estimate.p50, locale, { compact: true })}
          </b>
        </span>
        <span className="text-end text-muted-foreground">
          P90{' '}
          <b className="block text-sm text-foreground">
            {formatAED(estimate.p90, locale, { compact: true })}
          </b>
        </span>
      </div>
      {!compact && estimate.factors.length > 0 && (
        <div className="grid gap-1.5 border-t pt-3">
          <p className="text-xs text-muted-foreground">{t('factors')}</p>
          {estimate.factors.slice(0, 4).map((factor) => (
            <div key={factor.feature} className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate">{factorLabel(factor)}</span>
              <span
                className={cn(
                  'shrink-0 figure font-semibold',
                  factor.impact >= 0 ? 'text-success' : 'text-destructive',
                )}
              >
                {factor.impact >= 0 ? '+' : '−'}
                {formatAED(Math.abs(factor.impact), locale, { compact: true })}
              </span>
            </div>
          ))}
          <p className="text-[11px] text-muted-foreground">{t('disclaimer')}</p>
        </div>
      )}
    </div>
  );
}
