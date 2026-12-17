// Locale-aware formatting. Arabic uses Latin digits, as is common in the UAE.

const intlLocale = (locale: string) => (locale === 'ar' ? 'ar-AE-u-nu-latn' : 'en-AE');

const cache = new Map<string, Intl.NumberFormat>();
function numberFormat(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let format = cache.get(key);
  if (!format) {
    format = new Intl.NumberFormat(intlLocale(locale), options);
    cache.set(key, format);
  }
  return format;
}

/** Integer fils to "AED 45,500". Whole dirhams unless there are fils to show. */
export function formatAED(
  fils: number | null | undefined,
  locale: string,
  options: { compact?: boolean } = {},
): string {
  if (fils === null || fils === undefined) return '—';
  const whole = fils % 100 === 0;
  return numberFormat(locale, {
    style: 'currency',
    currency: 'AED',
    currencyDisplay: locale === 'ar' ? 'symbol' : 'code',
    notation: options.compact ? 'compact' : 'standard',
    minimumFractionDigits: options.compact || whole ? 0 : 2,
    maximumFractionDigits: options.compact ? 1 : whole ? 0 : 2,
  }).format(fils / 100);
}

/** Just the number part ("45,500"), for big figures with a separate currency label. */
export function formatAmount(fils: number | null | undefined, locale: string): string {
  if (fils === null || fils === undefined) return '—';
  return numberFormat(locale, { maximumFractionDigits: 0 }).format(Math.round(fils / 100));
}

export function formatNumber(value: number, locale: string): string {
  return numberFormat(locale, { maximumFractionDigits: 1 }).format(value);
}

export function formatKm(km: number, locale: string): string {
  return numberFormat(locale, {
    style: 'unit',
    unit: 'kilometer',
    maximumFractionDigits: 0,
  }).format(km);
}

export function formatPercent(value: number, locale: string, digits = 0): string {
  return numberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: digits,
  }).format(value / 100);
}

export interface DurationParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalSeconds: number;
}

export function splitDuration(ms: number): DurationParts {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(totalSeconds / 86_400),
    hours: Math.floor((totalSeconds % 86_400) / 3_600),
    minutes: Math.floor((totalSeconds % 3_600) / 60),
    seconds: totalSeconds % 60,
    totalSeconds,
  };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "2d 04:12:09", "04:12:09" or "12:09". */
export function formatClock(ms: number, dayLabel = 'd'): string {
  const { days, hours, minutes, seconds } = splitDuration(ms);
  const time =
    days > 0 || hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;
  return days > 0 ? `${days}${dayLabel} ${time}` : time;
}

export function formatDateTime(
  value: string | Date,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' },
): string {
  return new Intl.DateTimeFormat(intlLocale(locale), { timeZone: 'Asia/Dubai', ...options }).format(
    new Date(value),
  );
}

export function formatRelative(value: string | Date, now: number, locale: string): string {
  const seconds = Math.round((new Date(value).getTime() - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(intlLocale(locale), { numeric: 'auto', style: 'short' });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, 'second');
  if (abs < 3_600) return rtf.format(Math.round(seconds / 60), 'minute');
  if (abs < 86_400) return rtf.format(Math.round(seconds / 3_600), 'hour');
  return rtf.format(Math.round(seconds / 86_400), 'day');
}
