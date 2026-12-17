'use client';

import { ArrowRightIcon, GavelIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { CarImage } from '@/components/auctions/car-image';
import { Countdown } from '@/components/auctions/countdown';
import { StatusPill } from '@/components/auctions/badges';
import { Skeleton } from '@/components/ui/skeleton';
import { Link } from '@/i18n/navigation';
import type { AuctionCard } from '@/lib/api/types';
import { formatAED, formatAmount, formatNumber } from '@/lib/format';
import { useAuctions, useMarketStats } from '@/lib/queries';
import { useCardTicker } from '@/lib/realtime/hooks';
import { CurrencyMark } from '@/components/auctions/currency';

export function HeroStats() {
  const t = useTranslations('home.stats');
  const locale = useLocale();
  const { data } = useMarketStats();
  const items = [
    { label: t('live'), value: data ? formatNumber(data.liveCount, locale) : '–' },
    { label: t('bidsHour'), value: data ? formatNumber(data.bidsLastHour, locale) : '–' },
    {
      label: t('sold7d'),
      value: data ? formatAED(data.soldValueLast7Days, locale, { compact: true }) : '–',
    },
    { label: t('extensions'), value: data ? formatNumber(data.extensionsLast24H, locale) : '–' },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-4">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex flex-col justify-between gap-1 bg-card/80 px-4 py-3 backdrop-blur"
        >
          <dt className="text-[11px] tracking-wider text-muted-foreground uppercase">
            {item.label}
          </dt>
          <dd className="figure text-2xl font-bold">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Spotlight({ card }: { card: AuctionCard }) {
  const t = useTranslations('home');
  const locale = useLocale();
  const live = useCardTicker(card);
  return (
    <Link
      href={`/auctions/${card.id}`}
      className="group relative block overflow-hidden rounded-3xl border bg-card shadow-2xl shadow-black/40"
    >
      <div className="relative aspect-[4/3]">
        <CarImage
          src={card.image}
          alt={card.title}
          priority
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent" />
        <div className="absolute start-4 top-4 flex items-center gap-2">
          <StatusPill status={live.status} />
          <span className="rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase backdrop-blur">
            {t('spotlight')}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 grid gap-3 p-5 text-white">
          <p className="font-display text-3xl leading-none font-bold tracking-wide uppercase">
            {card.title}
          </p>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] tracking-wider text-white/70 uppercase">
                {live.currentPrice ? t('currentBid') : t('startingBid')}
              </p>
              <motion.p
                key={live.flash}
                initial={live.flash ? { scale: 1.1, color: 'var(--primary)' } : false}
                animate={{ scale: 1, color: '#ffffff' }}
                transition={{ duration: 0.7 }}
                className="origin-[inline-start] figure text-5xl leading-none font-bold"
              >
                <CurrencyMark className="me-1 text-lg text-white/70" />
                {formatAmount(live.currentPrice ?? card.startingPrice, locale)}
              </motion.p>
            </div>
            <div className="text-end">
              <p className="text-[11px] tracking-wider text-white/70 uppercase">{t('endsIn')}</p>
              <Countdown target={live.endsAt} className="text-4xl font-bold" />
            </div>
          </div>
          <p className="inline-flex items-center gap-2 text-sm text-white/80">
            <GavelIcon className="size-4 text-primary" />
            {t('spotlightBids', { count: live.bidCount })}
            <span className="ms-auto inline-flex items-center gap-1 font-semibold text-primary">
              {t('joinRoom')}
              <ArrowRightIcon className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
            </span>
          </p>
        </div>
      </div>
    </Link>
  );
}

export function HeroSpotlight() {
  const { data, isPending } = useAuctions({ tab: 'live', sort: 'ending_soon', pageSize: 1 });
  if (isPending) return <Skeleton className="aspect-[4/3] rounded-3xl" />;
  const card = data?.items[0];
  if (!card) return null;
  return <Spotlight card={card} />;
}
