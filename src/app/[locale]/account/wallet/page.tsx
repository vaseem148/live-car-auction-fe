import { WalletView } from '@/components/account/wallet';
import { resolveLocale } from '@/i18n/params';

export default async function Page({ params }: PageProps<'/[locale]/account/wallet'>) {
  await resolveLocale(params);
  return <WalletView />;
}
