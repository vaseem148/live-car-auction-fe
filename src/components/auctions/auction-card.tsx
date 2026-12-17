'use client';

import { GaugeIcon, GavelIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import type { AuctionCard as Card } from '@/lib/api/types';
import { formatAED, formatAmount, formatKm } from '@/lib/format';
import { useCardTicker } from '@/lib/realtime/hooks';
import { cn } from '@/lib/utils';
import { StatusPill } from './badges';
import { CarImage } from './car-image';
import { Countdown } from './countdown';
import { CurrencyMark } from '@/components/auctions/currency';

export function AuctionCard({ card, priority }: { card: Card; priority?: boolean }) {
  const t = useTranslations('card');
  const ts = useTranslations('spec');
  const te = useTranslations('emirate');
  const locale = useLocale();
  const live = useCardTicker(card);
  const status = live.status;
  const price = status === 'live' ? live.currentPrice : (card.hammerPrice ?? card.currentPrice);
  const ended = status === 'ended' || status === 'settled';

  return (
    <Link
      href={`/auctions/${card.id}`}
      className="group grid overflow-hidden rounded-2xl border bg-card transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <CarImage
          src={card.image}
          alt={card.title}
          priority={priority}
          sizes="(min-width: 1280px) 400px, (min-width: 640px) 50vw, 100vw"
          className="transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <StatusPill status={status} outcome={card.outcome} />
          <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white/90 backdrop-blur">
            {t('lot', { number: card.lotNumber })}
          </span>
        </div>
        {(status === 'live' || status === 'scheduled') && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent p-3 pt-10">
            <Countdown
              target={status === 'live' ? live.endsAt : card.startsAt}
              mode={status === 'live' ? 'ends' : 'starts'}
              showLabel
              className="text-2xl font-bold text-white"
            />
          </div>
        )}
      </div>
      <div className="grid gap-3 p-4">
        <div className="grid gap-1">
          <h3 className="line-clamp-1 font-semibold">{card.title}</h3>
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <span>{formatKm(card.mileageKm, locale)}</span>
            <span aria-hidden>·</span>
            <span>{ts(card.spec)}</span>
            <span aria-hidden>·</span>
            <span>{te(card.emirate)}</span>
          </p>
        </div>
        <div className="flex items-end justify-between gap-3">
          <div className="grid gap-0.5">
            <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              {status === 'live'
                ? live.currentPrice
                  ? t('currentBid')
                  : t('startingBid')
                : ended
                  ? card.outcome === 'sold'
                    ? t('soldFor')
                    : t('highestBid')
                  : t('startingBid')}
            </p>
            <motion.p
              key={live.flash}
              initial={live.flash ? { scale: 1.08, color: 'var(--primary)' } : false}
              animate={{ scale: 1, color: 'var(--foreground)' }}
              transition={{ duration: 0.6 }}
              className={cn('origin-[inline-start] figure text-3xl leading-none font-bold')}
            >
              <CurrencyMark className="me-1 text-sm font-semibold text-muted-foreground" />
              {formatAmount(price ?? card.startingPrice, locale)}
            </motion.p>
          </div>
          <div className="grid justify-items-end gap-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <GavelIcon className="size-3.5" />
              {t('bids', { count: live.bidCount })}
            </span>
            <span className="inline-flex items-center gap-1">
              <GaugeIcon className="size-3.5" />
              {t('inspection', { score: card.inspectionScore })}
            </span>
          </div>
        </div>
        {card.estimateP50 && (
          <p className="border-t pt-3 text-xs text-muted-foreground">
            {t('estimate', { value: formatAED(card.estimateP50, locale, { compact: true }) })}
          </p>
        )}
      </div>
    </Link>
  );
}
