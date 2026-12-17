import { FraudQueue } from '@/components/admin/fraud';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/admin/fraud'>) {
  await resolveLocale(params);
  return <FraudQueue />;
}
