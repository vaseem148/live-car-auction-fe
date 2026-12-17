// Pure state machine for one auction room. Every server event carries the full live state plus
// the bids it created, and a per-auction sequence number that lets the client detect gaps.
import type { AuctionLiveState, BidOut, BidResult } from '../api/types';

export type RoomEvent = Partial<AuctionLiveState> & {
  type: string;
  auctionId?: string;
  seq: number;
};

export const FEED_LIMIT = 40;

export function mergeBids(incoming: BidOut[] = [], existing: BidOut[] = []): BidOut[] {
  const seen = new Set<number>();
  return [...incoming, ...existing]
    .filter((bid) => (seen.has(bid.id) ? false : (seen.add(bid.id), true)))
    .sort((a, b) => b.id - a.id)
    .slice(0, FEED_LIMIT);
}

export interface ApplyResult {
  state: AuctionLiveState;
  /** The event skipped at least one sequence number: the feed may be missing bids. */
  gap: boolean;
  /** Older than what we have: ignored. */
  stale: boolean;
}

export function applyEvent(state: AuctionLiveState | null, event: RoomEvent): ApplyResult {
  const { type: _type, auctionId: _auctionId, ...fields } = event;
  if (!state || event.type === 'snapshot') {
    const base = (state ?? {}) as AuctionLiveState;
    const next = { ...base, ...fields } as AuctionLiveState;
    next.bids =
      event.type === 'snapshot' ? mergeBids(fields.bids) : mergeBids(fields.bids, base.bids);
    return { state: next, gap: false, stale: false };
  }
  if (event.seq <= state.seq) return { state, gap: false, stale: true };
  const next = { ...state, ...fields, bids: mergeBids(fields.bids, state.bids) };
  return { state: next, gap: event.seq > state.seq + 1, stale: false };
}

/**
 * Merges our own bid's HTTP response. The WebSocket event for the same change may arrive before
 * or after it; the sequence number is not advanced here, so the authoritative event still applies.
 */
export function applyBidResult(state: AuctionLiveState, result: BidResult): AuctionLiveState {
  if (result.seq <= state.seq) return state;
  return {
    ...state,
    currentPrice: result.currentPrice,
    minNextBid: result.minNextBid,
    endsAt: result.endsAt,
    leaderIsYou: result.leading,
    bids: mergeBids(result.bids, state.bids),
  };
}
