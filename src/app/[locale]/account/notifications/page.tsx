import { NotificationsView } from '@/components/account/notifications';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/account/notifications'>) {
  await resolveLocale(params);
  return <NotificationsView />;
}
