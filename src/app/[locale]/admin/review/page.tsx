import { ReviewQueue } from '@/components/admin/review';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/admin/review'>) {
  await resolveLocale(params);
  return <ReviewQueue />;
}
