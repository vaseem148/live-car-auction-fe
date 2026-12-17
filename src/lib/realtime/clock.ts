// Server clock shared by every countdown: one interval for the whole page, offset from ping/pong.
import { useSyncExternalStore } from 'react';

let offsetMs = 0;
let bestRttMs = Number.POSITIVE_INFINITY;
let current = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const subscribers = new Set<() => void>();

/** Seed from a REST response (`serverTime`) until a WebSocket round trip gives a better value. */
export function seedOffset(serverTime: string, receivedAt = Date.now()): void {
  if (bestRttMs !== Number.POSITIVE_INFINITY) return;
  offsetMs = Date.parse(serverTime) - receivedAt;
}

/** NTP-style: keep the sample with the smallest round trip; assume symmetric latency. */
export function recordPong(clientTime: number, serverTime: string, now = Date.now()): void {
  const rtt = now - clientTime;
  if (rtt < 0 || rtt >= bestRttMs) return;
  bestRttMs = rtt;
  offsetMs = Date.parse(serverTime) - (clientTime + rtt / 2);
}

export const serverNow = () => Date.now() + offsetMs;
export const clockOffset = () => offsetMs;

function subscribe(callback: () => void): () => void {
  subscribers.add(callback);
  if (!timer) {
    current = serverNow();
    timer = setInterval(() => {
      current = serverNow();
      subscribers.forEach((notify) => notify());
    }, 250);
  }
  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

/** Server time in ms, re-rendering four times a second. 0 during server rendering. */
export function useServerNow(): number {
  return useSyncExternalStore(
    subscribe,
    () => current || serverNow(),
    () => 0,
  );
}
