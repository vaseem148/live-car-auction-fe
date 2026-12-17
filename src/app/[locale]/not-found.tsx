import { CarFrontIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { EmptyState } from '@/components/states/states';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('common');
  return (
    <div className="container-page py-20">
      <EmptyState
        icon={CarFrontIcon}
        title={t('notFoundTitle')}
        body={t('notFoundBody')}
        action={
          <Button asChild>
            <Link href="/auctions">{t('browseAuctions')}</Link>
          </Button>
        }
      />
    </div>
  );
}
