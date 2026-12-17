import { AdminOverview } from '@/components/admin/overview';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/admin'>) {
  await resolveLocale(params);
  return <AdminOverview />;
}
