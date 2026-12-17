'use client';

import { useTranslations } from 'next-intl';

/** The currency mark shown before big tabular amounts: "AED" in English, "د.إ" in Arabic. */
export function CurrencyMark({ className }: { className?: string }) {
  const t = useTranslations('common');
  return <span className={className}>{t('aed')}</span>;
}
