'use client';

import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, XIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { CardGridSkeleton, EmptyState, ErrorState } from '@/components/states/states';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { usePathname, useRouter } from '@/i18n/navigation';
import type { BrowseTab } from '@/lib/api/types';
import { toFils } from '@/lib/money';
import { useAuctions, useMakes } from '@/lib/queries';
import { AuctionCard } from './auction-card';

const TABS: BrowseTab[] = ['live', 'upcoming', 'ended'];
const BODY_TYPES = ['sedan', 'suv', 'coupe', 'convertible', 'pickup', 'hatchback'] as const;
const EMIRATES = [
  'dubai',
  'abu_dhabi',
  'sharjah',
  'ajman',
  'ras_al_khaimah',
  'fujairah',
  'umm_al_quwain',
] as const;
const SPECS = ['gcc', 'american', 'european', 'japanese', 'korean', 'canadian'] as const;
const SORTS: Record<BrowseTab, string[]> = {
  live: ['ending_soon', 'price_asc', 'price_desc', 'most_bids', 'newest'],
  upcoming: ['starting_soon', 'price_asc', 'price_desc', 'newest'],
  ended: ['recently_ended', 'price_desc', 'price_asc', 'most_bids'],
};
const MAX_PRICES = [50_000, 100_000, 200_000, 400_000, 800_000];
const MILEAGES = [20_000, 50_000, 100_000, 150_000];
const PAGE_SIZE = 12;

const FILTER_KEYS = [
  'q',
  'make',
  'bodyType',
  'emirate',
  'spec',
  'maxPrice',
  'yearFrom',
  'maxMileage',
];

export function BrowseView() {
  const t = useTranslations('browse');
  const tb = useTranslations('body');
  const te = useTranslations('emirate');
  const ts = useTranslations('spec');
  const tc = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const makes = useMakes();

  const get = (key: string) => searchParams.get(key) ?? '';
  const tabParam = get('tab');
  const tab: BrowseTab = (TABS as string[]).includes(tabParam) ? (tabParam as BrowseTab) : 'live';
  const page = Math.max(1, Number(get('page')) || 1);
  const [search, setSearch] = useState(get('q'));

  const update = (changes: Record<string, string | number | undefined>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(changes)) {
      if (value === undefined || value === '') next.delete(key);
      else next.set(key, String(value));
    }
    if (!('page' in changes)) next.delete('page');
    router.replace({ pathname, query: Object.fromEntries(next.entries()) }, { scroll: false });
  };

  // Debounce the free-text search into the URL.
  useEffect(() => {
    const handle = setTimeout(() => {
      if (search !== (searchParams.get('q') ?? '')) update({ q: search.trim() || undefined });
    }, 350);
    return () => clearTimeout(handle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const query = searchParams.toString();
  const params = useMemo(
    () => ({
      tab,
      page,
      pageSize: PAGE_SIZE,
      q: get('q') || undefined,
      make: get('make') || undefined,
      bodyType: get('bodyType') || undefined,
      emirate: get('emirate') || undefined,
      spec: get('spec') || undefined,
      maxPrice: get('maxPrice') ? toFils(Number(get('maxPrice'))) : undefined,
      yearFrom: get('yearFrom') ? Number(get('yearFrom')) : undefined,
      maxMileage: get('maxMileage') ? Number(get('maxMileage')) : undefined,
      sort: get('sort') || undefined,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [query],
  );
  const { data, isPending, isError, refetch, isFetching } = useAuctions(params);
  const activeFilters = FILTER_KEYS.filter((key) => get(key));
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  const years = Array.from({ length: 12 }, (_, i) => new Date().getFullYear() - i);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label={t('tabsLabel')}
          value={tab}
          onChange={(value) =>
            update({ tab: value === 'live' ? undefined : value, sort: undefined })
          }
          options={TABS.map((value) => ({ value, label: t(`tabs.${value}`) }))}
        />
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {data ? t('results', { count: data.total }) : ' '}
        </p>
      </div>

      <div className="grid gap-3 rounded-2xl border bg-card p-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
        <label className="relative sm:col-span-2 lg:col-span-2 xl:col-span-2">
          <span className="sr-only">{t('search')}</span>
          <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('searchPlaceholder')}
            className="ps-9"
          />
        </label>
        <NativeSelect
          aria-label={t('make')}
          value={get('make')}
          onChange={(e) => update({ make: e.target.value })}
        >
          <option value="">{t('allMakes')}</option>
          {makes.data?.map((m) => (
            <option key={m.make} value={m.make}>
              {m.make} ({m.count})
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('body')}
          value={get('bodyType')}
          onChange={(e) => update({ bodyType: e.target.value })}
        >
          <option value="">{t('allBodies')}</option>
          {BODY_TYPES.map((value) => (
            <option key={value} value={value}>
              {tb(value)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('emirate')}
          value={get('emirate')}
          onChange={(e) => update({ emirate: e.target.value })}
        >
          <option value="">{t('allEmirates')}</option>
          {EMIRATES.map((value) => (
            <option key={value} value={value}>
              {te(value)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('spec')}
          value={get('spec')}
          onChange={(e) => update({ spec: e.target.value })}
        >
          <option value="">{t('allSpecs')}</option>
          {SPECS.map((value) => (
            <option key={value} value={value}>
              {ts(value)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('maxPrice')}
          value={get('maxPrice')}
          onChange={(e) => update({ maxPrice: e.target.value })}
        >
          <option value="">{t('anyPrice')}</option>
          {MAX_PRICES.map((value) => (
            <option key={value} value={value}>
              {t('upTo', { value: value.toLocaleString('en') })}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('sort')}
          value={get('sort')}
          onChange={(e) => update({ sort: e.target.value })}
        >
          <option value="">{t(`sorts.${SORTS[tab][0]}` as never)}</option>
          {SORTS[tab].slice(1).map((value) => (
            <option key={value} value={value}>
              {t(`sorts.${value}` as never)}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('yearFrom')}
          value={get('yearFrom')}
          onChange={(e) => update({ yearFrom: e.target.value })}
        >
          <option value="">{t('anyYear')}</option>
          {years.map((year) => (
            <option key={year} value={year}>
              {t('fromYear', { year })}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label={t('mileage')}
          value={get('maxMileage')}
          onChange={(e) => update({ maxMileage: e.target.value })}
        >
          <option value="">{t('anyMileage')}</option>
          {MILEAGES.map((value) => (
            <option key={value} value={value}>
              {t('underKm', { value: value.toLocaleString('en') })}
            </option>
          ))}
        </NativeSelect>
        {activeFilters.length > 0 && (
          <Button
            variant="ghost"
            className="justify-self-start"
            onClick={() => {
              setSearch('');
              update(Object.fromEntries(FILTER_KEYS.map((key) => [key, undefined])));
            }}
          >
            <XIcon />
            {t('clear')}
          </Button>
        )}
      </div>

      {isPending ? (
        <CardGridSkeleton count={6} />
      ) : isError ? (
        <ErrorState
          title={tc('errorTitle')}
          body={tc('errorBody')}
          action={
            <Button variant="outline" onClick={() => void refetch()}>
              {tc('retry')}
            </Button>
          }
        />
      ) : data.items.length === 0 ? (
        <EmptyState
          title={t(`empty.${tab}`)}
          body={activeFilters.length ? t('emptyFiltered') : undefined}
        />
      ) : (
        <>
          <div
            className="grid gap-5 transition-opacity data-[fetching=true]:opacity-70 sm:grid-cols-2 xl:grid-cols-3"
            data-fetching={isFetching}
          >
            {data.items.map((card, index) => (
              <AuctionCard key={card.id} card={card} priority={index < 3} />
            ))}
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="icon"
                aria-label={t('previous')}
                disabled={page <= 1}
                onClick={() => update({ page: page - 1 })}
              >
                <ChevronLeftIcon className="rtl:rotate-180" />
              </Button>
              <span className="text-sm text-muted-foreground">{t('page', { page, pages })}</span>
              <Button
                variant="outline"
                size="icon"
                aria-label={t('next')}
                disabled={page >= pages}
                onClick={() => update({ page: page + 1 })}
              >
                <ChevronRightIcon className="rtl:rotate-180" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
