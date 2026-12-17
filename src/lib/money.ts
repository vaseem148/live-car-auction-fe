// Mirrors the API's money rules for previews. The server stays the source of truth.

/** Money is integer fils (AED x 100) everywhere. */
export const FILS_PER_AED = 100;
export const toAed = (fils: number) => fils / FILS_PER_AED;
export const toFils = (aed: number) => Math.round(aed * FILS_PER_AED);

const TIERS: [ceilingAed: number, incrementAed: number][] = [
  [50_000, 500],
  [200_000, 1_000],
];
const TOP_INCREMENT_AED = 2_500;

export function incrementFor(priceFils: number): number {
  for (const [ceiling, increment] of TIERS) {
    if (priceFils < toFils(ceiling)) return toFils(increment);
  }
  return toFils(TOP_INCREMENT_AED);
}

/** Three one-tap amounts: the minimum, then one and two increments above it. */
export function quickBids(minNextBid: number): number[] {
  const second = minNextBid + incrementFor(minNextBid);
  return [minNextBid, second, second + incrementFor(second)];
}

export const BUYER_PREMIUM_RATE = 0.05;
export const MIN_BUYER_PREMIUM = toFils(500);
export const VAT_RATE = 0.05;

/** Hammer + 5% buyer's premium (min AED 500) + 5% VAT on the premium only. */
export function invoicePreview(hammer: number) {
  const premium = Math.max(Math.round(hammer * BUYER_PREMIUM_RATE), MIN_BUYER_PREMIUM);
  const vat = Math.round(premium * VAT_RATE);
  return { hammer, premium, vat, total: hammer + premium + vat };
}
