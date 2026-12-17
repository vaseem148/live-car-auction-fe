'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Button } from '@/components/ui/button';
import { usePathname, useRouter } from '@/i18n/navigation';

export function LocaleSwitcher() {
  const locale = useLocale();
  const t = useTranslations('nav');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [pending, startTransition] = useTransition();
  const next = locale === 'ar' ? 'en' : 'ar';

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      aria-label={t('language')}
      className="font-semibold"
      onClick={() =>
        startTransition(() => {
          const query = Object.fromEntries(searchParams.entries());
          router.replace({ pathname, query }, { locale: next });
        })
      }
    >
      <span className="hidden sm:inline">{next === 'ar' ? 'العربية' : 'English'}</span>
      <span className="sm:hidden" lang={next}>
        {next === 'ar' ? 'ع' : 'EN'}
      </span>
    </Button>
  );
}
