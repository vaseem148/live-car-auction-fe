import { SellerDashboardView } from '@/components/seller/seller-dashboard';
import { resolveLocale } from '@/i18n/params';

export default async function SellerPage({ params }: PageProps<'/[locale]/seller'>) {
  await resolveLocale(params);
  return <SellerDashboardView />;
}
