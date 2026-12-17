'use client';

import { useTranslations } from 'next-intl';
import { ErrorState } from '@/components/states/states';
import { Button } from '@/components/ui/button';

export default function Error({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('common');
  return (
    <div className="container-page py-20">
      <ErrorState
        title={t('errorTitle')}
        body={t('errorBody')}
        action={
          <Button variant="outline" onClick={reset}>
            {t('retry')}
          </Button>
        }
      />
    </div>
  );
}
