import { ListingFormView } from '@/components/seller/listing-form';
import { resolveLocale } from '@/i18n/params';

export default async function NewListingPage({ params }: PageProps<'/[locale]/seller/new'>) {
  await resolveLocale(params);
  return <ListingFormView />;
}
