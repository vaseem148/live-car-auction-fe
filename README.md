# Muzayada — web

The frontend of **Muzayada** (مزايدة, "auction"), a live car-auction platform for the UAE: inspected cars sold in real-time rooms, with anti-sniping, proxy bidding, a machine-learning fair-price band and full English/Arabic (RTL) support.

This repository is the Next.js app. The Python/FastAPI backend (bidding engine, WebSockets, job queue, ML model, fraud detection) lives in **[vaseem148/live-car-auction-be](https://github.com/vaseem148/live-car-auction-be)**.

![Live auction room](docs/screenshots/live-room.png)

| English landing                                     | Arabic landing (RTL)                               |
| --------------------------------------------------- | -------------------------------------------------- |
| ![English landing](docs/screenshots/landing-en.png) | ![Arabic landing](docs/screenshots/landing-ar.png) |

| Live room on a phone, in Arabic                                         | Admin overview                                |
| ----------------------------------------------------------------------- | --------------------------------------------- |
| ![Arabic live room on mobile](docs/screenshots/live-room-ar-mobile.png) | ![Admin overview](docs/screenshots/admin.png) |

## What you can do

| Who      | What                                                                                                                                                                                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Everyone | Browse **Live / Upcoming / Ended** lots with filters (make, body, emirate, spec, price, year, mileage), sort and search, all kept in the URL. Watch any live room without signing in.                                                                                                              |
| Bidder   | Bid in one tap at valid increments or type an amount; set a **secret max bid** and let the system bid for you; see the total you would pay (buyer's premium + VAT) before bidding; watchlist; deposits, buying power and a ledger; pay invoices with the deposit and a (test) card; notifications. |
| Seller   | Dashboard of lots and results; create a listing with photo uploads, catalogue-driven make/model, inspection grades and a **live fair-price estimate** while typing; submit for review; accept a below-reserve offer or relist.                                                                     |
| Admin    | Platform overview with a bids chart and a live monitor (fast-forward a lot in demo mode), review queue (approve now, schedule, request changes), settlement, **shill-bidding review queue**, user management.                                                                                      |

### The live room

- Price, bid count and leader update over a WebSocket the moment any bid lands; the new price flashes.
- Bidders are masked as paddles ("Bidder #106"); your own bids say **You**.
- The countdown runs on **server time**: the client measures its clock offset with ping/pong (keeping the lowest-latency sample), so every viewer sees the same seconds.
- A bid in the last 60 seconds extends the clock; the room shows an "extended" chip and the timer resets.
- Green "you're the highest bidder" and red "you've been outbid" banners, plus toasts when you're outbid elsewhere.
- Fair-price meter: the model's P10–P90 band, where the current bid sits in it, and the factors that move the estimate (mileage vs typical for its age, spec, service history…), worded in the reader's language.
- If the socket drops, it reconnects with backoff, re-subscribes and resyncs from a fresh snapshot; sequence numbers detect missed events.

## Stack

| Concern        | Choice                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------- |
| Framework      | Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)                         |
| Styling        | Tailwind CSS v4, shadcn/ui on Radix primitives, dark-first theme with one electric accent |
| Data           | TanStack Query v5, a small typed `fetch` client, types generated from the API's OpenAPI   |
| Realtime       | One WebSocket per tab with ticket auth, room ref-counting, clock sync and resync          |
| i18n           | next-intl: `/en` and `/ar` with full RTL, typed message keys, Latin digits in Arabic      |
| Motion         | Motion (Framer Motion) for price flashes, banners and the meter; honours reduced motion   |
| Charts, toasts | Recharts, Sonner                                                                          |
| Quality        | ESLint 9 (Next + React hooks rules), Prettier, Vitest, GitHub Actions                     |

Type: Barlow Condensed for display and tabular figures, Inter for text, IBM Plex Sans Arabic for Arabic.

## How it talks to the API

```mermaid
flowchart LR
  B[Browser] -- "REST /api/* (same origin)" --> N[Next.js]
  N -- "rewrite to API_URL" --> A[FastAPI]
  B -- "wss /api/ws?ticket=..." --> A
```

- **REST through a rewrite.** `next.config.ts` rewrites `/api/*` to `API_URL`, so the browser only ever talks to its own origin and the httpOnly refresh cookie is first-party.
- **Tokens.** The access token lives in memory only. On a 401 the client makes one shared refresh call (concurrent requests wait for it) and replays the request; the refresh token rotates on every use.
- **Types.** `pnpm gen:api` regenerates `src/lib/api/schema.d.ts` from the running API's OpenAPI document; `src/lib/api/types.ts` gives the schemas friendly names. The generated file is committed so the app builds without the API.
- **Idempotency.** Bids, max bids, deposits and payments send an `Idempotency-Key`, so a retry after a network error can't bid twice.
- **WebSockets** can't go through a rewrite, so the client fetches a 30-second single-use ticket over REST and connects to `NEXT_PUBLIC_WS_URL/api/ws?ticket=…`. The API checks the ticket and the `Origin`. Outgoing messages are throttled below the server's rate limit.
- **Money** is integer fils (1 AED = 100 fils) end to end; formatting uses `Intl` (`en-AE`, and `ar-AE` with Latin digits). The client mirrors the increment tiers and invoice rules only to suggest amounts and preview totals; the server decides.

## Run it

Requirements: Node.js 22 (`.nvmrc`) and pnpm 11. Start the API first (see its README; it listens on port 4002).

```bash
cp .env.example .env.local
pnpm install
pnpm dev            # http://localhost:3002
```

Demo accounts (password `Demo@123`), also available as one-click buttons on the sign-in page:

| Email                   | Role                              |
| ----------------------- | --------------------------------- |
| `bidder@muzayada.demo`  | Bidder with a deposit             |
| `bidder2@muzayada.demo` | Second bidder, to outbid yourself |
| `seller@muzayada.demo`  | Dealer                            |
| `admin@muzayada.demo`   | Admin                             |

Test cards for deposits and payments: `4242 4242 4242 4242` succeeds, `4000 0000 0000 0002` is declined. Nothing is charged.

### Environment

| Variable               | Used                                            | Default                 |
| ---------------------- | ----------------------------------------------- | ----------------------- |
| `API_URL`              | server-side `/api` rewrite (read at build time) | `http://localhost:4002` |
| `NEXT_PUBLIC_WS_URL`   | WebSocket base URL (inlined at build time)      | `ws://localhost:4002`   |
| `NEXT_PUBLIC_SITE_URL` | absolute URLs in metadata                       | `http://localhost:3002` |

### Scripts

| Command             | What it does                                      |
| ------------------- | ------------------------------------------------- |
| `pnpm dev`          | Dev server on port 3002                           |
| `pnpm build`        | Production build                                  |
| `pnpm start`        | Serve the production build on port 3002           |
| `pnpm lint`         | ESLint                                            |
| `pnpm typecheck`    | Generate route types, then `tsc --noEmit`         |
| `pnpm test`         | Vitest                                            |
| `pnpm format:check` | Prettier check (code, Markdown, YAML, JSON)       |
| `pnpm gen:api`      | Regenerate API types from `http://localhost:4002` |

## Tests

Vitest covers the logic that would hurt most if it broke:

- **Money rules:** increment tiers, quick-bid amounts, buyer's premium with its AED 500 minimum and VAT on the premium only.
- **Formatting:** AED in both languages, Latin digits in Arabic, countdown clocks.
- **Realtime reducer:** events apply in order, stale and duplicate events are ignored, a gap in sequence numbers asks for a resync, snapshots replace state, your own bid shows immediately without advancing the sequence.
- **Translations:** English and Arabic have the same keys, no empty strings and the same placeholders.

## Docker and deployment

- **Vercel:** import the repository; `vercel.json` pins pnpm 11.3.0. Set `API_URL` (for example `https://muzayada-api.onrender.com`) and `NEXT_PUBLIC_WS_URL` (`wss://muzayada-api.onrender.com`), then set the API's `WEB_ORIGIN` to the Vercel URL so CORS and the WebSocket Origin check accept it.
- **Docker:** `docker build --build-arg API_URL=https://api.example.com --build-arg NEXT_PUBLIC_WS_URL=wss://api.example.com -t muzayada-web .` builds a standalone Next.js server that runs as a non-root user on port 3002.
- **CI** (`.github/workflows/ci.yml`): install, format check, lint, typecheck, tests, build and a Docker build on every push and pull request.

## Project layout

```text
src/
  app/[locale]/        pages: landing, auctions, auctions/[id] (live room), login, register,
                       account/*, seller/*, admin/*
  components/
    room/              bid panel, bid feed, gallery, fair-price meter, specs, inspection
    auctions/          cards, browse view with URL-synced filters, countdown, badges
    account/ seller/ admin/ home/ layout/ states/ ui/
  lib/
    api/               fetch client, generated schema, type aliases
    realtime/          socket client, clock sync, room reducer, React hooks
    auth/              session provider (in-memory access token, silent refresh)
    money.ts format.ts queries.ts
  i18n/                routing and request config
  proxy.ts             locale routing (Next.js 16 proxy, formerly middleware)
messages/              en.json, ar.json
```

## Known limitations

- Notification details, seller descriptions and inspector notes are written by the API or by people, so they stay in English in the Arabic UI; titles, labels and price factors are translated.
- Payments are simulated and the fair-price model is trained on synthetic market data; this is a portfolio project, not a real marketplace.
- Car photos come from Unsplash; extra gallery shots are crops of the same photo.
