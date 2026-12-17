import { SettlementQueue } from '@/components/admin/settlement';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/admin/settlement'>) {
  await resolveLocale(params);
  return <SettlementQueue />;
}
