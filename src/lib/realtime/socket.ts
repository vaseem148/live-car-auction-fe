// One WebSocket per tab. Authenticated sockets use a short-lived single-use ticket fetched over
// REST; anonymous visitors can still watch. Reconnects with backoff and resubscribes every room
// (the server answers each subscribe with a fresh snapshot, so nothing is missed).
import { api } from '../api/client';
import type { WsTicket } from '../api/types';
import { WS_URL } from '../config';
import { recordPong, seedOffset } from './clock';
import type { RoomEvent } from './room';

export type SocketStatus = 'idle' | 'connecting' | 'open' | 'reconnecting';
export type ServerMessage = { type: string; auctionId?: string; [key: string]: unknown };
type RoomListener = (event: RoomEvent) => void;

/** The server drops messages beyond 10 per second per socket; stay under it. */
const MAX_SENDS_PER_SECOND = 8;
const PING_INTERVAL_MS = 15_000;

class RealtimeClient {
  private ws: WebSocket | null = null;
  private status: SocketStatus = 'idle';
  private authenticated = false;
  private generation = 0;
  private attempt = 0;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private pingTimer: ReturnType<typeof setInterval> | undefined;
  private outbox: string[] = [];
  private sentAt: number[] = [];
  private pumpTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly rooms = new Map<string, Set<RoomListener>>();
  private readonly listeners = new Set<(message: ServerMessage) => void>();
  private readonly statusListeners = new Set<(status: SocketStatus) => void>();

  /** (Re)connect, e.g. after sign-in or sign-out, so events are personalised for the new user. */
  start(authenticated: boolean): void {
    if (this.status !== 'idle' && authenticated === this.authenticated) return;
    this.authenticated = authenticated;
    this.attempt = 0;
    void this.connect();
  }

  stop(): void {
    this.generation += 1;
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    this.ws?.close(1000);
    this.ws = null;
    this.setStatus('idle');
  }

  getStatus = () => this.status;

  onStatus(listener: (status: SocketStatus) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  onMessage(listener: (message: ServerMessage) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  subscribe(auctionId: string, listener: RoomListener): () => void {
    let members = this.rooms.get(auctionId);
    if (!members) {
      members = new Set();
      this.rooms.set(auctionId, members);
      this.send({ type: 'subscribe', auctionId });
    }
    members.add(listener);
    return () => {
      members.delete(listener);
      if (members.size === 0 && this.rooms.get(auctionId) === members) {
        this.rooms.delete(auctionId);
        this.send({ type: 'unsubscribe', auctionId });
      }
    };
  }

  /** Ask for a fresh snapshot after a sequence gap. */
  resync(auctionId: string): void {
    if (this.rooms.has(auctionId)) this.send({ type: 'subscribe', auctionId });
  }

  private async connect(): Promise<void> {
    const generation = ++this.generation;
    clearTimeout(this.retryTimer);
    clearInterval(this.pingTimer);
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close(1000);
      this.ws = null;
    }
    this.setStatus(this.attempt === 0 ? 'connecting' : 'reconnecting');

    let url = `${WS_URL}/api/ws`;
    if (this.authenticated) {
      try {
        const ticket = await api<WsTicket>('/ws/ticket', { method: 'POST' });
        url += `?ticket=${encodeURIComponent(ticket.ticket)}`;
      } catch {
        // Fall back to an anonymous socket: public events still flow.
      }
    }
    if (generation !== this.generation) return;

    const ws = new WebSocket(url);
    this.ws = ws;
    ws.onopen = () => {
      this.attempt = 0;
      this.outbox = [];
      this.setStatus('open');
      for (const auctionId of this.rooms.keys()) this.send({ type: 'subscribe', auctionId });
      // A few quick pings calibrate the clock offset, then one every 15 s keeps it fresh.
      [0, 400, 1200].forEach((delay) => setTimeout(() => this.ping(), delay));
      this.pingTimer = setInterval(() => this.ping(), PING_INTERVAL_MS);
    };
    ws.onmessage = (event) => {
      try {
        this.handle(JSON.parse(String(event.data)) as ServerMessage);
      } catch {
        // Ignore malformed frames.
      }
    };
    ws.onclose = () => {
      if (generation !== this.generation) return;
      clearInterval(this.pingTimer);
      this.ws = null;
      this.scheduleReconnect();
    };
  }

  private scheduleReconnect(): void {
    const base = Math.min(10_000, 500 * 2 ** this.attempt);
    this.attempt += 1;
    this.setStatus('reconnecting');
    this.retryTimer = setTimeout(() => void this.connect(), base * (0.7 + Math.random() * 0.6));
  }

  /** Reconnect right away when the tab comes back or the network returns. */
  wake(): void {
    if (this.status === 'reconnecting') void this.connect();
  }

  private handle(message: ServerMessage): void {
    if (message.type === 'pong' && typeof message.clientTime === 'number') {
      recordPong(message.clientTime, String(message.serverTime));
      return;
    }
    if (message.type === 'hello' && typeof message.serverTime === 'string') {
      seedOffset(message.serverTime);
    }
    if (message.auctionId) {
      this.rooms.get(message.auctionId)?.forEach((listener) => listener(message as RoomEvent));
    }
    this.listeners.forEach((listener) => listener(message));
  }

  private ping(): void {
    this.send({ type: 'ping', clientTime: Date.now() });
  }

  private send(message: Record<string, unknown>): void {
    if (this.ws?.readyState !== WebSocket.OPEN) return; // resent from onopen
    this.outbox.push(JSON.stringify(message));
    this.pump();
  }

  private pump(): void {
    clearTimeout(this.pumpTimer);
    const now = Date.now();
    this.sentAt = this.sentAt.filter((at) => now - at < 1000);
    while (this.outbox.length && this.sentAt.length < MAX_SENDS_PER_SECOND) {
      if (this.ws?.readyState !== WebSocket.OPEN) return;
      this.ws.send(this.outbox.shift()!);
      this.sentAt.push(now);
    }
    if (this.outbox.length)
      this.pumpTimer = setTimeout(() => this.pump(), 1000 - (now - this.sentAt[0]));
  }

  private setStatus(status: SocketStatus): void {
    if (status === this.status) return;
    this.status = status;
    this.statusListeners.forEach((listener) => listener(status));
  }
}

let client: RealtimeClient | null = null;

/** The tab's realtime client (null during server rendering). */
export function getRealtime(): RealtimeClient | null {
  if (typeof window === 'undefined') return null;
  client ??= new RealtimeClient();
  return client;
}
