'use client';

import { CheckIcon, ClipboardCheckIcon, ClockIcon, XIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { CarImage } from '@/components/auctions/car-image';
import { FairPriceMeter } from '@/components/room/fair-price-meter';
import { EmptyState, PageHeader, RowsSkeleton } from '@/components/states/states';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/input';
import type { ReviewItem } from '@/lib/api/types';
import { useErrorMessage } from '@/lib/errors';
import { formatAED, formatKm } from '@/lib/format';
import { useAdminAction, useReviewQueue } from '@/lib/queries';

const inOneHour = () => new Date(Date.now() + 3_600_000).toISOString();

export function ReviewQueue() {
  const t = useTranslations('admin.review');
  const tSpec = useTranslations('spec');
  const tEmirate = useTranslations('emirate');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { data, isPending } = useReviewQueue();
  const action = useAdminAction();
  const [rejecting, setRejecting] = useState<ReviewItem | null>(null);
  const [note, setNote] = useState('');

  const approve = (id: string, inHour: boolean) =>
    action.mutate(
      {
        path: `/admin/auctions/${id}/approve`,
        body: inHour ? { startsAt: inOneHour() } : {},
      },
      {
        onSuccess: () => toast.success(t('approved')),
        onError: (e) => toast.error(errorMessage(e)),
      },
    );

  const reject = () => {
    if (!rejecting) return;
    action.mutate(
      { path: `/admin/auctions/${rejecting.listing.id}/reject`, body: { note } },
      {
        onSuccess: () => {
          toast.success(t('rejected'));
          setRejecting(null);
          setNote('');
        },
        onError: (e) => toast.error(errorMessage(e)),
      },
    );
  };

  return (
    <div className="grid gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {isPending ? (
        <RowsSkeleton />
      ) : !data?.length ? (
        <EmptyState icon={ClipboardCheckIcon} title={t('empty')} />
      ) : (
        <ul className="grid gap-4">
          {data.map((item) => {
            const { listing } = item;
            const v = listing.vehicle;
            return (
              <li
                key={listing.id}
                className="grid gap-4 rounded-2xl border bg-card p-4 lg:grid-cols-[200px_minmax(0,1fr)_280px]"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl">
                  <CarImage src={v.images[0]} alt="" sizes="200px" />
                </div>
                <div className="grid content-start gap-2">
                  <p className="text-xs text-muted-foreground">
                    {t('by', { seller: item.sellerName, lot: listing.lotNumber })}
                  </p>
                  <p className="text-lg font-semibold">{listing.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatKm(v.mileageKm, locale)} · {tSpec(v.spec)} · {tEmirate(v.emirate)} ·{' '}
                    {t('photos', { count: v.images.length })} ·{' '}
                    {t('inspection', { score: v.inspectionScore })}
                  </p>
                  <p className="text-sm">
                    {t('prices', {
                      start: formatAED(listing.startingPrice, locale),
                      reserve: listing.reservePrice
                        ? formatAED(listing.reservePrice, locale)
                        : t('noReserve'),
                    })}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      disabled={action.isPending}
                      onClick={() => approve(listing.id, false)}
                    >
                      <CheckIcon />
                      {t('approveNow')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => approve(listing.id, true)}
                    >
                      <ClockIcon />
                      {t('approveLater')}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => setRejecting(item)}
                    >
                      <XIcon />
                      {t('reject')}
                    </Button>
                  </div>
                </div>
                {listing.estimate && (
                  <div className="rounded-xl border p-3">
                    <FairPriceMeter
                      estimate={listing.estimate}
                      price={listing.reservePrice ?? listing.startingPrice}
                      compact
                    />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Dialog open={!!rejecting} onOpenChange={(open) => !open && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('rejectTitle')}</DialogTitle>
          </DialogHeader>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('notePlaceholder')}
            rows={4}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejecting(null)}>
              {t('cancel')}
            </Button>
            <Button
              variant="destructive"
              disabled={note.trim().length < 3 || action.isPending}
              onClick={reject}
            >
              {t('send')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
