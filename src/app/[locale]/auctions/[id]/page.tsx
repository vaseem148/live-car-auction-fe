import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LiveRoomView } from '@/components/room/live-room-view';
import { resolveLocale } from '@/i18n/params';

export async function generateMetadata({
  params,
}: PageProps<'/[locale]/auctions/[id]'>): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: locale as 'en' | 'ar', namespace: 'room' });
  return { title: t('metaTitle') };
}

export default async function AuctionPage({ params }: PageProps<'/[locale]/auctions/[id]'>) {
  await resolveLocale(params);
  const { id } = await params;
  return <LiveRoomView id={id} />;
}
