'use client';

import { useQueryClient } from '@tanstack/react-query';
import {
  BellIcon,
  BellOffIcon,
  CrownIcon,
  GavelIcon,
  ShieldAlertIcon,
  TimerResetIcon,
  TrophyIcon,
  UsersIcon,
  WalletIcon,
  ZapIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ReserveBadge, StatusPill } from '@/components/auctions/badges';
import { Countdown } from '@/components/auctions/countdown';
import { LiveDot } from '@/components/layout/live-dot';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Segmented } from '@/components/ui/segmented';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import { ApiError } from '@/lib/api/client';
import type { AuctionDetail, AuctionLiveState, BidResult } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { useErrorMessage } from '@/lib/errors';
import { formatAED, formatAmount } from '@/lib/format';
import { invoicePreview, quickBids, toAed, toFils } from '@/lib/money';
import { usePlaceBid, useSetMaxBid, useWatch } from '@/lib/queries';
import type { RoomSignals } from '@/lib/realtime/hooks';
import type { SocketStatus } from '@/lib/realtime/socket';
import { cn } from '@/lib/utils';
import { CurrencyMark } from '@/components/auctions/currency';

export function BidPanel({
  detail,
  live,
  signals,
  socket,
  onOwnBid,
}: {
  detail: AuctionDetail;
  live: AuctionLiveState;
  signals: RoomSignals;
  socket: SocketStatus;
  onOwnBid: (result: BidResult) => void;
}) {
  const t = useTranslations('room');
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const queryClient = useQueryClient();
  const { status: authStatus, user } = useAuth();
  const placeBid = usePlaceBid(detail.id);
  const setMaxBid = useSetMaxBid(detail.id);
  const watch = useWatch(detail.id);
  const me = detail.me;

  const [mode, setMode] = useState<'bid' | 'max'>('bid');
  const [customAed, setCustomAed] = useState('');
  // Our proxy max mirrors the server value, but an accepted max-bid updates it immediately.
  const serverMax = me?.myMax ?? null;
  const [myMax, setMyMax] = useState<number | null>(serverMax);
  const [seenServerMax, setSeenServerMax] = useState(serverMax);
  if (serverMax !== seenServerMax) {
    setSeenServerMax(serverMax);
    setMyMax(serverMax);
  }

  // Show the "extended" chip for a moment after every anti-sniping extension.
  const [ackedExtensions, setAckedExtensions] = useState(signals.extensions);
  const showExtended = signals.extensions > ackedExtensions;
  useEffect(() => {
    if (!showExtended) return;
    const timer = setTimeout(() => setAckedExtensions(signals.extensions), 2600);
    return () => clearTimeout(timer);
  }, [showExtended, signals.extensions]);

  const isLive = live.status === 'live';
  const ended = live.status === 'ended' || live.status === 'settled';
  const hasBid = !!me?.hasBid || live.bids?.some((bid) => bid.isYou);
  const leading = !!live.leaderIsYou;
  const canBid = authStatus === 'authenticated' && user.role === 'bidder' && !me?.isSeller;
  const amount = customAed ? toFils(Number(customAed)) : live.minNextBid;
  const validAmount = Number.isFinite(amount) && amount >= live.minNextBid && amount % 100 === 0;
  const busy = placeBid.isPending || setMaxBid.isPending;
  const overPower = me && amount > me.available + (leading ? (live.currentPrice ?? 0) : 0);
  const preview = invoicePreview(amount);

  const submit = async (value = amount) => {
    try {
      const result =
        mode === 'max' ? await setMaxBid.mutateAsync(value) : await placeBid.mutateAsync(value);
      onOwnBid(result);
      setCustomAed('');
      if (result.yourMax) setMyMax(result.yourMax);
      const message = t(`outcomes.${result.outcome}`);
      if (result.leading) toast.success(message);
      else toast.warning(message);
      void queryClient.invalidateQueries({ queryKey: ['auctions', 'detail', detail.id] });
      void queryClient.invalidateQueries({ queryKey: ['me'] });
    } catch (error) {
      const insufficient = error instanceof ApiError && error.code === 'INSUFFICIENT_BUYING_POWER';
      toast.error(errorMessage(error), {
        action: insufficient
          ? { label: t('addDeposit'), onClick: () => router.push('/account/wallet') }
          : undefined,
      });
    }
  };

  return (
    <section
      className="relative overflow-hidden rounded-2xl border bg-card"
      aria-label={t('panel')}
    >
      <div className="flex items-center justify-between gap-3 border-b px-5 py-3">
        <StatusPill status={live.status} outcome={live.outcome} />
        <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
          {isLive && (
            <>
              <LiveDot tone={socket === 'open' ? 'success' : 'muted'} />
              {socket === 'open' ? t('realtime') : t('reconnecting')}
            </>
          )}
        </span>
      </div>

      <div className="grid gap-5 p-5">
        {(isLive || live.status === 'scheduled') && (
          <div className="relative">
            <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
              {isLive ? t('timeLeft') : t('opensIn')}
            </p>
            <Countdown
              target={isLive ? live.endsAt : live.startsAt}
              mode={isLive ? 'ends' : 'starts'}
              urgentSeconds={detail.antiSnipeSeconds}
              className="text-5xl font-bold"
            />
            <AnimatePresence>
              {showExtended && (
                <motion.span
                  key={signals.extensions}
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute end-0 top-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground"
                  role="status"
                >
                  <TimerResetIcon className="size-3.5" />
                  {t('extended', { seconds: detail.antiSnipeSeconds })}
                </motion.span>
              )}
            </AnimatePresence>
            {isLive && live.extensionCount > 0 && (
              <p className="mt-1 text-xs text-muted-foreground">
                {t('extensions', { count: live.extensionCount })}
              </p>
            )}
          </div>
        )}

        <div className="grid gap-1">
          <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">
            {ended
              ? live.outcome === 'sold'
                ? t('soldFor')
                : t('highestBid')
              : live.currentPrice
                ? t('currentBid')
                : t('startingBid')}
          </p>
          <div className="flex flex-wrap items-end gap-x-3 gap-y-2">
            <motion.p
              key={live.currentPrice ?? 'start'}
              initial={signals.lastChangeSeq ? { scale: 1.06, color: 'var(--primary)' } : false}
              animate={{ scale: 1, color: 'var(--foreground)' }}
              transition={{ duration: 0.7 }}
              className="origin-[inline-start] figure text-5xl leading-none font-bold"
            >
              <CurrencyMark className="me-1.5 text-lg font-semibold text-muted-foreground" />
              {formatAmount(live.currentPrice ?? detail.startingPrice, locale)}
            </motion.p>
            <ReserveBadge state={live.reserveState} />
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <GavelIcon className="size-3.5" />
              {t('bidCount', { count: live.bidCount })}
            </span>
            <span className="inline-flex items-center gap-1">
              <UsersIcon className="size-3.5" />
              {t('bidders', { count: live.participantCount })}
            </span>
            <span className="inline-flex items-center gap-1">
              <BellIcon className="size-3.5" />
              {t('watchers', { count: detail.watchers })}
            </span>
          </p>
        </div>

        <AnimatePresence mode="wait">
          {isLive && canBid && hasBid && (
            <motion.div
              key={leading ? 'leading' : `outbid-${signals.outbids}`}
              initial={{ opacity: 0, y: 6 }}
              animate={
                leading ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, x: [0, -8, 8, -5, 5, 0] }
              }
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4 }}
              className={cn(
                'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold',
                leading ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive',
              )}
              role="status"
            >
              {leading ? <CrownIcon className="size-5" /> : <ShieldAlertIcon className="size-5" />}
              <span className="grid">
                {leading ? t('winning') : t('outbid')}
                {leading && myMax && (
                  <span className="text-xs font-normal opacity-80">
                    {t('yourMax', { value: formatAED(myMax, locale) })}
                  </span>
                )}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {ended && live.winnerIsYou && (
          <div className="grid gap-3 rounded-xl bg-success/15 p-4 text-success">
            <p className="flex items-center gap-2 font-semibold">
              <TrophyIcon className="size-5" />
              {t('youWon')}
            </p>
            <Button asChild variant="outline" size="sm" className="justify-self-start">
              <Link href="/account/invoices">{t('payInvoice')}</Link>
            </Button>
          </div>
        )}
        {ended && !live.winnerIsYou && (
          <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
            {live.outcome ? t(`endedNote.${live.outcome}`) : t('closed')}
          </p>
        )}

        {isLive && authStatus === 'anonymous' && (
          <Button asChild size="lg">
            <Link href={{ pathname: '/login', query: { next: pathname } }}>{t('signInToBid')}</Link>
          </Button>
        )}
        {isLive && authStatus === 'authenticated' && !canBid && (
          <p className="rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
            {me?.isSeller ? t('ownListing') : t('biddersOnly')}
          </p>
        )}

        {isLive && canBid && (
          <div className="grid gap-4">
            <Segmented
              label={t('modeLabel')}
              value={mode}
              onChange={setMode}
              options={[
                { value: 'bid', label: t('modeBid') },
                { value: 'max', label: t('modeMax') },
              ]}
              className="w-full [&>button]:flex-1"
            />
            {mode === 'bid' ? (
              <div className="grid grid-cols-3 gap-2">
                {quickBids(live.minNextBid).map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCustomAed(String(toAed(value)))}
                    className={cn(
                      'cursor-pointer rounded-xl border px-2 py-2.5 figure text-lg font-semibold transition-colors hover:border-primary/60',
                      amount === value && 'border-primary bg-primary/10 text-primary',
                    )}
                  >
                    {formatAmount(value, locale)}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">{t('maxHelp')}</p>
            )}
            <label className="grid gap-1.5">
              <span className="text-xs text-muted-foreground">
                {mode === 'bid' ? t('yourBid') : t('yourMaxLabel')}
              </span>
              <div className="relative">
                <CurrencyMark className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground" />
                <Input
                  inputMode="numeric"
                  value={customAed}
                  onChange={(event) => setCustomAed(event.target.value.replace(/[^\d]/g, ''))}
                  placeholder={formatAmount(live.minNextBid, 'en').replace(/,/g, '')}
                  className="h-12 ps-12 figure text-xl font-semibold"
                  aria-invalid={!!customAed && !validAmount}
                />
              </div>
              <span className="text-xs text-muted-foreground">
                {t('minimum', {
                  value: formatAED(live.minNextBid, locale),
                  increment: formatAED(live.increment, locale),
                })}
              </span>
            </label>
            <Button
              size="lg"
              className="h-14 text-base font-bold"
              disabled={!validAmount || busy}
              onClick={() => void submit()}
            >
              {mode === 'bid' ? <GavelIcon /> : <ZapIcon />}
              {busy
                ? t('placing')
                : mode === 'bid'
                  ? t('placeBid', { value: formatAED(amount, locale) })
                  : t('setMax', { value: formatAED(amount, locale) })}
            </Button>
            <div className="grid gap-1 rounded-xl bg-secondary/60 p-3 text-xs text-muted-foreground">
              <p className="flex justify-between gap-2">
                <span>{t('ifYouWin')}</span>
                <b className="figure text-sm text-foreground">{formatAED(preview.total, locale)}</b>
              </p>
              <p>
                {t('breakdown', {
                  premium: formatAED(preview.premium, locale),
                  vat: formatAED(preview.vat, locale),
                })}
              </p>
              {me && (
                <p className={cn('flex items-center gap-1.5 pt-1', overPower && 'text-warning')}>
                  <WalletIcon className="size-3.5" />
                  {t('available', { value: formatAED(me.available, locale) })}
                  {overPower && (
                    <Link href="/account/wallet" className="ms-auto font-semibold underline">
                      {t('addDeposit')}
                    </Link>
                  )}
                </p>
              )}
            </div>
          </div>
        )}

        {authStatus === 'authenticated' && user.role === 'bidder' && !me?.isSeller && !ended && (
          <Button
            variant="outline"
            disabled={watch.isPending}
            onClick={() => watch.mutate(!me?.watching)}
          >
            {me?.watching ? <BellOffIcon /> : <BellIcon />}
            {me?.watching ? t('unwatch') : t('watch')}
          </Button>
        )}
      </div>
    </section>
  );
}
