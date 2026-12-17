import { InvoicesView } from '@/components/account/invoices';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/account/invoices'>) {
  await resolveLocale(params);
  return <InvoicesView />;
}
