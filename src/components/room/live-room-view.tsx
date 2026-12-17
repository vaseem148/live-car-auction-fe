'use client';

import { ArrowLeftIcon, BadgeCheckIcon, CarFrontIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState, ErrorState } from '@/components/states/states';
import { Link } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/client';
import { formatDateTime } from '@/lib/format';
import { useAuctionDetail } from '@/lib/queries';
import { useAuctionRoom, useSocketStatus } from '@/lib/realtime/hooks';
import { BidFeed } from './bid-feed';
import { BidPanel } from './bid-panel';
import { FairPriceMeter } from './fair-price-meter';
import { Gallery } from './gallery';
import { InspectionReport, KeySpecs } from './specs';

export function LiveRoomView({ id }: { id: string }) {
  const t = useTranslations('room');
  const tc = useTranslations('common');
  const tSpec = useTranslations('spec');
  const tEmirate = useTranslations('emirate');
  const locale = useLocale();
  const { data: detail, isPending, isError, error, refetch } = useAuctionDetail(id);
  const room = useAuctionRoom(id, detail?.live);
  const socket = useSocketStatus();

  if (isPending) {
    return (
      <div className="container-page grid gap-8 py-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid content-start gap-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="aspect-[16/10] rounded-2xl" />
        </div>
        <Skeleton className="h-[520px] rounded-2xl" />
      </div>
    );
  }
  if (isError) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <div className="container-page py-16">
        {notFound ? (
          <EmptyState
            icon={CarFrontIcon}
            title={t('notFound')}
            action={
              <Button asChild variant="outline">
                <Link href="/auctions">{t('backToAuctions')}</Link>
              </Button>
            }
          />
        ) : (
          <ErrorState
            title={tc('errorTitle')}
            body={tc('errorBody')}
            action={
              <Button variant="outline" onClick={() => void refetch()}>
                {tc('retry')}
              </Button>
            }
          />
        )}
      </div>
    );
  }

  const live = room.state ?? detail.live;
  const { vehicle } = detail;

  return (
    <div className="container-page grid gap-x-8 gap-y-8 py-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="grid content-start gap-5 lg:col-start-1 lg:row-start-1">
        <Link
          href="/auctions"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4 rtl:rotate-180" />
          {t('backToAuctions')}
        </Link>
        <div className="grid gap-2">
          <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
            {t('lot', { number: detail.lotNumber })}
            {vehicle.trim && <span className="text-muted-foreground"> · {vehicle.trim}</span>}
          </p>
          <h1 className="font-display text-4xl leading-none font-bold tracking-wide uppercase md:text-5xl">
            {detail.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Badge variant="accent">{tSpec(vehicle.spec)}</Badge>
            <Badge variant="secondary">{tEmirate(vehicle.emirate)}</Badge>
            <Badge variant="secondary" className="gap-1">
              {detail.seller.verifiedDealer && <BadgeCheckIcon className="size-3.5 text-primary" />}
              {detail.seller.name}
            </Badge>
            {detail.isDemo && <Badge variant="outline">{t('demoLot')}</Badge>}
          </div>
        </div>
        <Gallery images={vehicle.images} title={detail.title} />
      </div>

      <aside className="grid content-start gap-4 lg:sticky lg:top-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
        <BidPanel
          detail={detail}
          live={live}
          signals={room.signals}
          socket={socket}
          onOwnBid={room.applyOwnBid}
        />
        {detail.estimate && (
          <section className="rounded-2xl border bg-card p-5">
            <FairPriceMeter estimate={detail.estimate} price={live.currentPrice ?? null} />
          </section>
        )}
        <section className="grid gap-3 rounded-2xl border bg-card p-5">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t('feed')}
          </h2>
          <BidFeed bids={live.bids ?? []} />
        </section>
      </aside>

      <div className="grid content-start gap-10 lg:col-start-1 lg:row-start-2">
        <KeySpecs vehicle={vehicle} />
        <InspectionReport vehicle={vehicle} />
        {vehicle.description && (
          <section className="grid gap-3">
            <h2 className="font-display text-2xl font-bold tracking-wide uppercase">
              {t('description')}
            </h2>
            <p className="leading-relaxed whitespace-pre-line text-muted-foreground">
              {vehicle.description}
            </p>
          </section>
        )}
        <p className="text-xs text-muted-foreground">
          {live.startsAt &&
            t('schedule', {
              start: formatDateTime(live.startsAt, locale),
              end: live.endsAt ? formatDateTime(live.endsAt, locale) : '—',
            })}
        </p>
      </div>
    </div>
  );
}
