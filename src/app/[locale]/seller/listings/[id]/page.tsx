import { ListingFormView } from '@/components/seller/listing-form';
import { resolveLocale } from '@/i18n/params';

export default async function EditListingPage({
  params,
}: PageProps<'/[locale]/seller/listings/[id]'>) {
  await resolveLocale(params);
  const { id } = await params;
  return <ListingFormView id={id} />;
}
