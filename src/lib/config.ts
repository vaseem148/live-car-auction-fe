/** The browser always calls same-origin /api/* (rewritten to the API by next.config.ts). */
export const SERVER_API_URL = (process.env.API_URL ?? 'http://localhost:4002').replace(/\/+$/, '');

/** WebSockets can't be rewritten, so the browser connects to the API host directly. */
export const WS_URL = (process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:4002').replace(/\/+$/, '');

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3002').replace(
  /\/+$/,
  '',
);
