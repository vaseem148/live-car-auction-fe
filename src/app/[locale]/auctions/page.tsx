import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { BrowseView } from '@/components/auctions/browse-view';
import { CardGridSkeleton, PageHeader } from '@/components/states/states';
import { resolveLocale } from '@/i18n/params';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/auctions'>): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: 'browse' });
  return { title: t('title') };
}

export default async function AuctionsPage({ params }: PageProps<'/[locale]/auctions'>) {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: 'browse' });
  return (
    <div className="container-page py-10">
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')} />
      <Suspense fallback={<CardGridSkeleton />}>
        <BrowseView />
      </Suspense>
    </div>
  );
}
