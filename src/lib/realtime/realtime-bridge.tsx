'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../auth/auth-provider';
import { getRealtime } from './socket';

/**
 * Starts the tab's socket once we know who is signed in, restarts it when that changes, and turns
 * user-level events into toasts and cache invalidations.
 */
export function RealtimeBridge() {
  const { status } = useAuth();
  const queryClient = useQueryClient();
  const t = useTranslations('notifications');

  useEffect(() => {
    const client = getRealtime();
    if (!client || status === 'loading') return;
    client.start(status === 'authenticated');
  }, [status]);

  useEffect(() => {
    const client = getRealtime();
    if (!client) return;
    const wake = () => {
      if (document.visibilityState === 'visible') client.wake();
    };
    window.addEventListener('online', wake);
    document.addEventListener('visibilitychange', wake);
    const off = client.onMessage((message) => {
      if (message.type === 'notification') {
        const kind = String(message.kind ?? '');
        const title = String(message.title ?? '');
        const body = String(message.body ?? '');
        const known = t.has(`kinds.${kind}` as never);
        const show = kind === 'outbid' ? toast.warning : kind === 'won' ? toast.success : toast;
        show(known ? t(`kinds.${kind}` as never) : title, { description: body });
        void queryClient.invalidateQueries({ queryKey: ['me'] });
      } else if (message.type === 'catalog.changed') {
        void queryClient.invalidateQueries({ queryKey: ['auctions'] });
      } else if (message.type === 'auction.closed' || message.type === 'auction.started') {
        void queryClient.invalidateQueries({ queryKey: ['auctions'] });
        void queryClient.invalidateQueries({ queryKey: ['me'] });
      }
    });
    return () => {
      off();
      window.removeEventListener('online', wake);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [queryClient, t]);

  return null;
}
