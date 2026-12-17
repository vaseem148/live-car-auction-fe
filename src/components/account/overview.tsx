'use client';

import { GavelIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { AuctionCard } from '@/components/auctions/auction-card';
import { CarImage } from '@/components/auctions/car-image';
import { StatusPill } from '@/components/auctions/badges';
import { Countdown } from '@/components/auctions/countdown';
import {
  CardGridSkeleton,
  EmptyState,
  ErrorState,
  PageHeader,
  RowsSkeleton,
  StatTile,
} from '@/components/states/states';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import type { MyBid } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { formatAED } from '@/lib/format';
import { useMeSummary, useMyBids, useWatchlist } from '@/lib/queries';
import { cn } from '@/lib/utils';

const STATE_TONE: Record<MyBid['state'], string> = {
  leading: 'bg-success/15 text-success',
  won: 'bg-success text-black',
  outbid: 'bg-destructive/15 text-destructive',
  lost: 'bg-secondary text-muted-foreground',
  reserve_not_met: 'bg-warning/15 text-warning',
};

export function AccountOverview() {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { user } = useAuth();
  const summary = useMeSummary();
  const bids = useMyBids();

  return (
    <div className="grid gap-8">
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('greeting', { name: user?.name.split(' ')[0] ?? '' })}
        subtitle={t('subtitle')}
      />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile
          label={t('stats.buyingPower')}
          value={
            summary.data ? formatAED(summary.data.buyingPower, locale, { compact: true }) : '–'
          }
          hint={
            summary.data && t('stats.held', { value: formatAED(summary.data.heldDeposit, locale) })
          }
          tone="primary"
        />
        <StatTile
          label={t('stats.available')}
          value={summary.data ? formatAED(summary.data.available, locale, { compact: true }) : '–'}
          hint={
            summary.data && t('stats.exposure', { value: formatAED(summary.data.exposure, locale) })
          }
        />
        <StatTile label={t('stats.leading')} value={summary.data?.leading ?? '–'} tone="success" />
        <StatTile
          label={t('stats.won')}
          value={summary.data?.won ?? '–'}
          hint={
            summary.data?.unpaidInvoices
              ? t('stats.unpaid', { count: summary.data.unpaidInvoices })
              : undefined
          }
        />
      </div>

      <section className="grid gap-4">
        <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t('myBids')}</h2>
        {bids.isPending ? (
          <RowsSkeleton />
        ) : bids.isError ? (
          <ErrorState title={tc('errorTitle')} body={tc('errorBody')} />
        ) : bids.data.length === 0 ? (
          <EmptyState
            icon={GavelIcon}
            title={t('noBids')}
            body={t('noBidsBody')}
            action={
              <Button asChild>
                <Link href="/auctions">{tc('browseAuctions')}</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid gap-3">
            {bids.data.map((bid) => (
              <li key={bid.auction.id}>
                <Link
                  href={`/auctions/${bid.auction.id}`}
                  className="flex items-center gap-4 rounded-2xl border bg-card p-3 transition-colors hover:border-primary/40"
                >
                  <div className="relative hidden aspect-[4/3] w-24 shrink-0 overflow-hidden rounded-xl sm:block">
                    <CarImage src={bid.auction.image} alt="" sizes="96px" />
                  </div>
                  <div className="grid min-w-0 flex-1 gap-1">
                    <p className="truncate font-semibold">{bid.auction.title}</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                      <StatusPill
                        status={bid.auction.status}
                        outcome={bid.auction.outcome}
                        className="text-[10px]"
                      />
                      {bid.auction.status === 'live' && (
                        <Countdown target={bid.auction.endsAt} className="text-sm" />
                      )}
                      <span>{t('paddle', { paddle: bid.myPaddle })}</span>
                    </p>
                  </div>
                  <div className="grid max-w-40 shrink-0 justify-items-end gap-1 text-end sm:max-w-none">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase',
                        STATE_TONE[bid.state],
                      )}
                    >
                      {t(`bidState.${bid.state}`)}
                    </span>
                    <span className="figure text-xl font-bold">
                      {formatAED(bid.auction.currentPrice ?? bid.auction.startingPrice, locale)}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {t('yourHighest', { value: formatAED(bid.myHighestBid, locale) })}
                      {bid.myMax ? ` · ${t('max', { value: formatAED(bid.myMax, locale) })}` : ''}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function WatchlistView() {
  const t = useTranslations('account');
  const tc = useTranslations('common');
  return (
    <WatchlistGrid
      emptyTitle={t('watchEmpty')}
      emptyBody={t('watchEmptyBody')}
      cta={tc('browseAuctions')}
      title={t('watchlist')}
    />
  );
}

function WatchlistGrid({
  title,
  emptyTitle,
  emptyBody,
  cta,
}: {
  title: string;
  emptyTitle: string;
  emptyBody: string;
  cta: string;
}) {
  const { data, isPending } = useWatchlist();
  return (
    <div className="grid gap-6">
      <PageHeader title={title} />
      {isPending ? (
        <CardGridSkeleton count={3} />
      ) : !data?.length ? (
        <EmptyState
          title={emptyTitle}
          body={emptyBody}
          action={
            <Button asChild>
              <Link href="/auctions">{cta}</Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {data.map((card) => (
            <AuctionCard key={card.id} card={card} />
          ))}
        </div>
      )}
    </div>
  );
}
