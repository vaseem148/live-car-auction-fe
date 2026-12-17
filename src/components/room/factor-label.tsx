'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { AccidentHistory, PriceFactor, ServiceHistory, Spec, Emirate } from '@/lib/api/types';
import { formatNumber } from '@/lib/format';

/**
 * The API words each price factor in English and also sends the values behind it, so the
 * label can be rebuilt in the reader's language. Unknown factors fall back to the API label.
 */
export function useFactorLabel() {
  const t = useTranslations('meter.factor');
  const tSpec = useTranslations('spec');
  const tAccident = useTranslations('accident');
  const tService = useTranslations('service');
  const tEmirate = useTranslations('emirate');
  const locale = useLocale();

  return (factor: PriceFactor): string => {
    const p = factor.params ?? {};
    switch (factor.feature) {
      case 'mileage_km':
        if (p.km === undefined || p.typicalKm === undefined) break;
        return t('mileage_km', {
          km: formatNumber(Number(p.km), locale),
          typicalKm: formatNumber(Number(p.typicalKm), locale),
        });
      case 'spec':
        if (!p.spec) break;
        return t('spec', { spec: tSpec(p.spec as Spec) });
      case 'inspection_score':
        if (p.score === undefined) break;
        return t('inspection_score', { score: Number(p.score) });
      case 'accident':
        if (!p.accident) break;
        return t('accident', { accident: tAccident(p.accident as AccidentHistory) });
      case 'service':
        if (!p.service) break;
        return t('service', { service: tService(p.service as ServiceHistory) });
      case 'emirate':
        if (!p.emirate) break;
        return t('emirate', { emirate: tEmirate(p.emirate as Emirate) });
      case 'colour_group':
        return t('colour_group');
      case 'owners':
        if (p.owners === undefined) break;
        return t('owners', { owners: Number(p.owners) });
    }
    return factor.label;
  };
}
