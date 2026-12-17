import { describe, expect, it } from 'vitest';
import { incrementFor, invoicePreview, quickBids, toFils } from './money';

describe('incrementFor', () => {
  it('follows the API tiers', () => {
    expect(incrementFor(toFils(49_999))).toBe(toFils(500));
    expect(incrementFor(toFils(50_000))).toBe(toFils(1_000));
    expect(incrementFor(toFils(199_999))).toBe(toFils(1_000));
    expect(incrementFor(toFils(200_000))).toBe(toFils(2_500));
  });
});

describe('quickBids', () => {
  it('offers the minimum and the next two valid steps', () => {
    expect(quickBids(toFils(49_500))).toEqual([toFils(49_500), toFils(50_000), toFils(51_000)]);
  });
});

describe('invoicePreview', () => {
  it('charges 5% premium with a AED 500 minimum and VAT on the premium only', () => {
    expect(invoicePreview(toFils(100_000))).toEqual({
      hammer: toFils(100_000),
      premium: toFils(5_000),
      vat: toFils(250),
      total: toFils(105_250),
    });
    expect(invoicePreview(toFils(6_000)).premium).toBe(toFils(500));
  });
});
