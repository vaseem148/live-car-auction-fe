'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { ApiError } from './api/client';

/** Turns an API error into a translated sentence; falls back to the server's English message. */
export function useErrorMessage() {
  const t = useTranslations('errors');
  return useCallback(
    (error: unknown): string => {
      if (error instanceof ApiError) {
        const key = error.code as never;
        if (t.has(key)) return t(key);
        return error.message || t('generic');
      }
      return t('generic');
    },
    [t],
  );
}
