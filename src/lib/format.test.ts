import { describe, expect, it } from 'vitest';
import { formatAED, formatAmount, formatClock, formatKm, splitDuration } from './format';

// Intl uses non-breaking spaces between the currency code and the number.
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ');

describe('formatAED', () => {
  it('formats whole dirhams from fils', () => {
    expect(plain(formatAED(4_550_000, 'en'))).toBe('AED 45,500');
  });

  it('shows fils only when there are some', () => {
    expect(plain(formatAED(123_456, 'en'))).toBe('AED 1,234.56');
  });

  it('uses Latin digits in Arabic', () => {
    const text = formatAED(4_550_000, 'ar');
    expect(text).toContain('45,500');
    expect(text).not.toMatch(/[٠-٩]/);
  });

  it('handles missing values', () => {
    expect(plain(formatAED(null, 'en'))).toBe('—');
    expect(formatAmount(undefined, 'en')).toBe('—');
  });

  it('can be compact', () => {
    expect(plain(formatAED(125_000_000, 'en', { compact: true }))).toBe('AED 1.3M');
  });
});

describe('durations', () => {
  it('splits milliseconds', () => {
    expect(splitDuration(90_061_000)).toMatchObject({ days: 1, hours: 1, minutes: 1, seconds: 1 });
  });

  it('never goes negative', () => {
    expect(splitDuration(-5_000).totalSeconds).toBe(0);
  });

  it('formats a countdown clock', () => {
    expect(formatClock(59_000)).toBe('00:59');
    expect(formatClock(3_725_000)).toBe('01:02:05');
    expect(formatClock(2 * 86_400_000 + 4 * 3_600_000)).toBe('2d 04:00:00');
  });
});

describe('formatKm', () => {
  it('adds the unit', () => {
    expect(plain(formatKm(58_000, 'en'))).toBe('58,000 km');
  });
});
