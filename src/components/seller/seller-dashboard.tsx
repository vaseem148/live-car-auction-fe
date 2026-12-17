'use client';

import {
  EyeIcon,
  GavelIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SendIcon,
  StoreIcon,
  UsersIcon,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { StatusPill } from '@/components/auctions/badges';
import { CarImage } from '@/components/auctions/car-image';
import { Countdown } from '@/components/auctions/countdown';
import { RequireRole } from '@/components/states/require-role';
import {
  EmptyState,
  ErrorState,
  PageHeader,
  RowsSkeleton,
  StatTile,
} from '@/components/states/states';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { useErrorMessage } from '@/lib/errors';
import { formatAED, formatPercent } from '@/lib/format';
import { useSellerAction, useSellerDashboard } from '@/lib/queries';

function Dashboard() {
  const t = useTranslations('seller');
  const tc = useTranslations('common');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { data, isPending, isError, refetch } = useSellerDashboard();
  const action = useSellerAction();

  const run = (id: string, kind: 'submit' | 'accept' | 'relist') =>
    action.mutate(
      { id, action: kind },
      {
        onSuccess: () => toast.success(t(`done.${kind}`)),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow={t('eyebrow')}
        title={t('title')}
        subtitle={t('subtitle')}
        action={
          <Button asChild size="lg">
            <Link href="/seller/new">
              <PlusIcon />
              {t('newListing')}
            </Link>
          </Button>
        }
      />
      {isPending ? (
        <RowsSkeleton rows={6} />
      ) : isError ? (
        <ErrorState
          title={tc('errorTitle')}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              {tc('retry')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-8">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <StatTile label={t('stats.live')} value={data.stats.live} tone="primary" />
            <StatTile
              label={t('stats.scheduled')}
              value={data.stats.scheduled}
              hint={t('stats.pending', { count: data.stats.pendingReview })}
            />
            <StatTile
              label={t('stats.sold')}
              value={data.stats.sold}
              hint={t('stats.unsold', { count: data.stats.unsold })}
              tone="success"
            />
            <StatTile
              label={t('stats.gross')}
              value={formatAED(data.stats.grossSales, locale, { compact: true })}
            />
            <StatTile
              label={t('stats.sellThrough')}
              value={
                data.stats.sellThroughPercent === null
                  ? '–'
                  : formatPercent(data.stats.sellThroughPercent, locale)
              }
            />
            <StatTile
              label={t('stats.vsEstimate')}
              value={
                data.stats.hammerVsEstimatePercent === null
                  ? '–'
                  : formatPercent(data.stats.hammerVsEstimatePercent, locale)
              }
              hint={t('stats.bids', {
                count: data.stats.totalBids,
                bidders: data.stats.uniqueBidders,
              })}
            />
          </div>

          <section className="grid gap-3">
            <h2 className="font-display text-2xl font-bold tracking-wide uppercase">
              {t('listings')}
            </h2>
            {data.auctions.length === 0 ? (
              <EmptyState icon={StoreIcon} title={t('empty')} body={t('emptyBody')} />
            ) : (
              <ul className="grid gap-3">
                {data.auctions.map(({ card, ...row }) => (
                  <li
                    key={card.id}
                    className="grid gap-3 rounded-2xl border bg-card p-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl">
                        <CarImage src={card.image} alt="" sizes="112px" />
                      </div>
                      <div className="grid min-w-0 gap-1">
                        <p className="truncate font-semibold">{card.title}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <StatusPill
                            status={card.status}
                            outcome={card.outcome}
                            className="text-[10px]"
                          />
                          <span>{t('lot', { number: card.lotNumber })}</span>
                          {card.status === 'live' && (
                            <Countdown target={card.endsAt} className="text-sm" />
                          )}
                          {card.status === 'scheduled' && (
                            <Countdown
                              target={card.startsAt}
                              mode="starts"
                              showLabel
                              className="text-sm"
                            />
                          )}
                          <span className="inline-flex items-center gap-1">
                            <GavelIcon className="size-3.5" />
                            {card.bidCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <UsersIcon className="size-3.5" />
                            {row.participantCount}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <EyeIcon className="size-3.5" />
                            {row.watchers}
                          </span>
                        </div>
                        {row.reviewNote && card.status === 'draft' && (
                          <p className="rounded-lg bg-warning/10 px-2.5 py-1.5 text-xs text-warning">
                            {t('reviewNote', { note: row.reviewNote })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 md:justify-end">
                      <div className="me-2 grid text-end">
                        <span className="text-[11px] text-muted-foreground uppercase">
                          {card.hammerPrice
                            ? t('hammer')
                            : card.currentPrice
                              ? t('current')
                              : t('start')}
                        </span>
                        <span className="figure text-xl font-bold">
                          {formatAED(
                            card.hammerPrice ?? card.currentPrice ?? card.startingPrice,
                            locale,
                          )}
                        </span>
                        {row.reservePrice && (
                          <span className="text-[11px] text-muted-foreground">
                            {t('reserve', { value: formatAED(row.reservePrice, locale) })}
                          </span>
                        )}
                      </div>
                      {row.canEdit && (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/seller/listings/${card.id}`}>
                            <PencilIcon />
                            {t('edit')}
                          </Link>
                        </Button>
                      )}
                      {card.status === 'draft' && (
                        <Button
                          size="sm"
                          disabled={action.isPending}
                          onClick={() => run(card.id, 'submit')}
                        >
                          <SendIcon />
                          {t('submit')}
                        </Button>
                      )}
                      {row.canAcceptHighest && (
                        <Button
                          size="sm"
                          disabled={action.isPending}
                          onClick={() => run(card.id, 'accept')}
                        >
                          {t('accept')}
                        </Button>
                      )}
                      {row.canRelist && (
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={action.isPending}
                          onClick={() => run(card.id, 'relist')}
                        >
                          <RotateCcwIcon />
                          {t('relist')}
                        </Button>
                      )}
                      {card.status !== 'draft' && card.status !== 'pending_review' && (
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/auctions/${card.id}`}>{t('view')}</Link>
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export function SellerDashboardView() {
  return (
    <RequireRole roles={['seller']}>
      <Dashboard />
    </RequireRole>
  );
}
