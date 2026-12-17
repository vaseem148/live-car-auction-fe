import { describe, expect, it } from 'vitest';
import type { AuctionLiveState, BidOut } from '../api/types';
import { applyBidResult, applyEvent, FEED_LIMIT, mergeBids } from './room';

const bid = (id: number, amount: number): BidOut => ({
  id,
  amount,
  paddle: 100 + id,
  kind: 'manual',
  matched: false,
  isYou: false,
  at: new Date(1_700_000_000_000 + id * 1000).toISOString(),
});

const state = (overrides: Partial<AuctionLiveState> = {}): AuctionLiveState => ({
  seq: 5,
  status: 'live',
  outcome: null,
  currentPrice: 4_000_000,
  minNextBid: 4_050_000,
  increment: 50_000,
  bidCount: 2,
  participantCount: 2,
  startsAt: null,
  endsAt: '2026-12-17T12:00:00Z',
  extensionCount: 0,
  extended: false,
  reserveState: 'not_met',
  leaderPaddle: 102,
  leaderIsYou: false,
  winnerIsYou: false,
  bids: [bid(2, 4_000_000), bid(1, 3_950_000)],
  serverTime: '2026-12-17T11:50:00Z',
  ...overrides,
});

describe('applyEvent', () => {
  it('applies the next event and prepends its bids', () => {
    const result = applyEvent(state(), {
      type: 'auction.updated',
      seq: 6,
      currentPrice: 4_050_000,
      bidCount: 3,
      bids: [bid(3, 4_050_000)],
    });
    expect(result.gap).toBe(false);
    expect(result.state.currentPrice).toBe(4_050_000);
    expect(result.state.bids?.map((b) => b.id)).toEqual([3, 2, 1]);
  });

  it('ignores stale or duplicate events', () => {
    const current = state();
    const result = applyEvent(current, { type: 'auction.updated', seq: 5, currentPrice: 1 });
    expect(result.stale).toBe(true);
    expect(result.state).toBe(current);
  });

  it('flags a sequence gap so the client can resync', () => {
    const result = applyEvent(state(), { type: 'auction.updated', seq: 8, bidCount: 9 });
    expect(result.gap).toBe(true);
    expect(result.state.bidCount).toBe(9);
  });

  it('replaces everything on a snapshot, even with a lower sequence number', () => {
    const result = applyEvent(state(), {
      ...state({ seq: 3, bids: [bid(9, 1)] }),
      type: 'snapshot',
    });
    expect(result.state.seq).toBe(3);
    expect(result.state.bids?.map((b) => b.id)).toEqual([9]);
  });
});

describe('mergeBids', () => {
  it('dedupes by id, sorts newest first and caps the feed', () => {
    const many = Array.from({ length: FEED_LIMIT + 5 }, (_, i) => bid(i + 1, i));
    const merged = mergeBids([bid(3, 3)], many);
    expect(merged).toHaveLength(FEED_LIMIT);
    expect(merged[0].id).toBe(FEED_LIMIT + 5);
    expect(new Set(merged.map((b) => b.id)).size).toBe(merged.length);
  });
});

describe('applyBidResult', () => {
  it('shows our own bid immediately without advancing the sequence', () => {
    const next = applyBidResult(state(), {
      outcome: 'LEADING',
      leading: true,
      message: 'ok',
      auctionId: 'a',
      currentPrice: 4_050_000,
      minNextBid: 4_100_000,
      endsAt: '2026-12-17T12:00:00Z',
      extended: false,
      yourMax: null,
      seq: 6,
      bids: [bid(3, 4_050_000)],
      serverTime: '2026-12-17T11:51:00Z',
      replayed: false,
    });
    expect(next.seq).toBe(5);
    expect(next.leaderIsYou).toBe(true);
    expect(next.currentPrice).toBe(4_050_000);
  });
});
