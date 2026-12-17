import { WatchlistView } from '@/components/account/overview';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/account/watchlist'>) {
  await resolveLocale(params);
  return <WatchlistView />;
}
