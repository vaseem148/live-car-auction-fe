import { UsersView } from '@/components/admin/users';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/admin/users'>) {
  await resolveLocale(params);
  return <UsersView />;
}
