'use client';

import { useTranslations } from 'next-intl';
import { AuctionCard } from '@/components/auctions/auction-card';
import { CardGridSkeleton, EmptyState } from '@/components/states/states';
import type { BrowseTab } from '@/lib/api/types';
import { useAuctions } from '@/lib/queries';

export function LotStrip({ tab, sort, count }: { tab: BrowseTab; sort: string; count: number }) {
  const t = useTranslations('browse');
  const { data, isPending, isError } = useAuctions({ tab, sort, pageSize: count });
  if (isPending) return <CardGridSkeleton count={count > 3 ? 3 : count} />;
  if (isError || !data.items.length) return <EmptyState title={t(`empty.${tab}`)} />;
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {data.items.map((card) => (
        <AuctionCard key={card.id} card={card} />
      ))}
    </div>
  );
}
