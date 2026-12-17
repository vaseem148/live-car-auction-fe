'use client';

import {
  BellIcon,
  CheckCheckIcon,
  CrownIcon,
  GavelIcon,
  ShieldAlertIcon,
  WalletIcon,
} from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { EmptyState, PageHeader, RowsSkeleton } from '@/components/states/states';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { formatRelative } from '@/lib/format';
import { useNotifications, useReadAllNotifications } from '@/lib/queries';
import { useServerNow } from '@/lib/realtime/clock';
import { cn } from '@/lib/utils';

const ICONS: Record<string, typeof BellIcon> = {
  outbid: ShieldAlertIcon,
  won: CrownIcon,
  sold: GavelIcon,
  payment_received: WalletIcon,
};

export function NotificationsView() {
  const t = useTranslations('notifications');
  const locale = useLocale();
  const now = useServerNow();
  const { data, isPending } = useNotifications();
  const readAll = useReadAllNotifications();

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t('title')}
        action={
          data && data.unread > 0 ? (
            <Button variant="outline" disabled={readAll.isPending} onClick={() => readAll.mutate()}>
              <CheckCheckIcon />
              {t('markAll')}
            </Button>
          ) : undefined
        }
      />
      {isPending ? (
        <RowsSkeleton />
      ) : !data?.items.length ? (
        <EmptyState icon={BellIcon} title={t('empty')} />
      ) : (
        <ul className="grid gap-2">
          {data.items.map((item) => {
            const Icon = ICONS[item.kind] ?? BellIcon;
            const auctionId = typeof item.data.auctionId === 'string' ? item.data.auctionId : null;
            const title = t.has(`kinds.${item.kind}` as never)
              ? t(`kinds.${item.kind}` as never)
              : item.title;
            const body = (
              <div
                className={cn(
                  'flex gap-3 rounded-xl border bg-card p-4 transition-colors',
                  !item.readAt && 'border-primary/40',
                  auctionId && 'hover:border-primary/60',
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary">
                  <Icon
                    className={cn(
                      'size-4',
                      item.kind === 'outbid' ? 'text-destructive' : 'text-primary',
                    )}
                  />
                </span>
                <div className="grid min-w-0 flex-1 gap-0.5">
                  <p className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{title}</span>
                    {now > 0 && (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatRelative(item.createdAt, now, locale)}
                      </span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">{item.body}</p>
                </div>
              </div>
            );
            return (
              <li key={item.id}>
                {auctionId ? <Link href={`/auctions/${auctionId}`}>{body}</Link> : body}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
