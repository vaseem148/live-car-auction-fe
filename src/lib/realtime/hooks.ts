'use client';

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AuctionCard, AuctionLiveState, BidResult } from '../api/types';
import { seedOffset } from './clock';
import { applyBidResult, applyEvent, type RoomEvent } from './room';
import { getRealtime, type SocketStatus } from './socket';

export function useSocketStatus(): SocketStatus {
  return useSyncExternalStore(
    (callback) => getRealtime()?.onStatus(callback) ?? (() => undefined),
    () => getRealtime()?.getStatus() ?? 'idle',
    () => 'idle',
  );
}

export interface RoomSignals {
  /** Increments whenever a bid in the final window pushed the end time out. */
  extensions: number;
  /** Increments when somebody else takes the lead from you. */
  outbids: number;
  /** Server time of the latest bid we saw arrive, for the price flash. */
  lastChangeSeq: number;
}

/** Live state for one auction: REST snapshot first, then WebSocket events on top. */
export function useAuctionRoom(auctionId: string, initial: AuctionLiveState | undefined) {
  const [state, setState] = useState<AuctionLiveState | undefined>(initial);
  const [signals, setSignals] = useState<RoomSignals>({
    extensions: 0,
    outbids: 0,
    lastChangeSeq: 0,
  });
  const stateRef = useRef(state);

  const commit = useCallback((next: AuctionLiveState | undefined) => {
    stateRef.current = next;
    setState(next);
  }, []);

  // A newer REST snapshot (refetch after reconnect, after our own bid) replaces older state.
  useEffect(() => {
    if (!initial) return;
    seedOffset(initial.serverTime);
    const current = stateRef.current;
    if (!current || initial.seq > current.seq) commit(initial);
  }, [initial, commit]);

  useEffect(() => {
    const client = getRealtime();
    if (!client) return;
    return client.subscribe(auctionId, (event: RoomEvent) => {
      const previous = stateRef.current ?? null;
      const { state: next, gap, stale } = applyEvent(previous, event);
      if (stale) return;
      commit(next);
      if (gap) client.resync(auctionId);
      if (event.type === 'snapshot' || !previous) return;
      setSignals((s) => ({
        extensions: s.extensions + (event.extended ? 1 : 0),
        outbids:
          s.outbids + (previous.leaderIsYou && !next.leaderIsYou && next.status === 'live' ? 1 : 0),
        lastChangeSeq: next.bidCount !== previous.bidCount ? next.seq : s.lastChangeSeq,
      }));
    });
  }, [auctionId, commit]);

  const applyOwnBid = useCallback(
    (result: BidResult) => {
      const current = stateRef.current;
      if (current) commit(applyBidResult(current, result));
    },
    [commit],
  );

  return { state, signals, applyOwnBid };
}

/** Price, end time and bid count for a card, kept live while it's on screen. */
export function useCardTicker(card: AuctionCard) {
  const [live, setLive] = useState({
    currentPrice: card.currentPrice,
    endsAt: card.endsAt,
    bidCount: card.bidCount,
    status: card.status,
    seq: -1,
    flash: 0,
  });

  useEffect(() => {
    const client = getRealtime();
    if (!client || card.status !== 'live') return;
    return client.subscribe(card.id, (event) => {
      setLive((prev) => {
        if (event.seq <= prev.seq) return prev;
        const changed = event.bidCount !== undefined && event.bidCount !== prev.bidCount;
        return {
          currentPrice: event.currentPrice ?? prev.currentPrice,
          endsAt: event.endsAt ?? prev.endsAt,
          bidCount: event.bidCount ?? prev.bidCount,
          status: event.status ?? prev.status,
          seq: event.seq,
          flash: changed && prev.seq !== -1 ? prev.flash + 1 : prev.flash,
        };
      });
    });
  }, [card.id, card.status]);

  return live;
}
