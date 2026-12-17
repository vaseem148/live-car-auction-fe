'use client';

import { FastForwardIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { ReserveBadge } from '@/components/auctions/badges';
import { Countdown } from '@/components/auctions/countdown';
import { LiveDot } from '@/components/layout/live-dot';
import { PageHeader, RowsSkeleton, StatTile } from '@/components/states/states';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { useErrorMessage } from '@/lib/errors';
import { formatAED, formatDateTime } from '@/lib/format';
import { useAdminAction, useAdminOverview } from '@/lib/queries';

export function AdminOverview() {
  const t = useTranslations('admin.overview');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { data } = useAdminOverview();
  const action = useAdminAction();

  if (!data) return <RowsSkeleton rows={6} />;
  const chart = data.bidsPerHour.map((row) => ({
    hour: formatDateTime(row.hour, locale, { hour: 'numeric' }),
    count: row.count,
  }));

  const fastForward = (id: string) =>
    action.mutate(
      { path: `/admin/auctions/${id}/fast-forward`, body: { seconds: 30 } },
      {
        onSuccess: () => toast.success(t('fastForwarded')),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  return (
    <div className="grid gap-8">
      <PageHeader eyebrow={t('eyebrow')} title={t('title')} subtitle={t('subtitle')} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <StatTile label={t('live')} value={data.live} tone="primary" />
        <StatTile label={t('bids24h')} value={data.bids24H} />
        <StatTile
          label={t('gmv')}
          value={formatAED(data.gmv30Days, locale, { compact: true })}
          hint={t('sold', { count: data.sold30Days })}
          tone="success"
        />
        <StatTile
          label={t('pending')}
          value={data.pendingReview}
          hint={t('scheduled', { count: data.scheduled })}
        />
        <StatTile
          label={t('flags')}
          value={data.openFlags}
          tone={data.openFlags ? 'destructive' : 'default'}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <section className="grid gap-3 rounded-2xl border bg-card p-5">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t('bidsPerHour')}
          </h2>
          <div className="h-52" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ left: -20, right: 4, top: 4 }}>
                <XAxis
                  dataKey="hour"
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  interval={2}
                />
                <YAxis
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: 'oklch(1 0 0 / 0.05)' }}
                  contentStyle={{
                    background: 'var(--popover)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                  }}
                />
                <Bar dataKey="count" name={t('bids')} fill="var(--primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className="grid content-start gap-3 rounded-2xl border bg-card p-5 text-sm">
          <h2 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t('system')}
          </h2>
          <p className="flex items-center justify-between">
            {t('realtime')}
            <span className="inline-flex items-center gap-2">
              <LiveDot tone={data.realtimeListening ? 'success' : 'live'} />
              {data.realtimeListening ? t('listening') : t('down')}
            </span>
          </p>
          <p className="flex justify-between">
            {t('sockets')}
            <b className="figure text-base">{data.wsConnections}</b>
          </p>
          <p className="flex justify-between">
            {t('jobsQueued')}
            <b className="figure text-base">{data.jobs.queued}</b>
          </p>
          <p className="flex justify-between">
            {t('jobsRunning')}
            <b className="figure text-base">{data.jobs.running}</b>
          </p>
          <p className="flex justify-between">
            {t('jobsDead')}
            <b className={`figure text-base ${data.jobs.dead ? 'text-destructive' : ''}`}>
              {data.jobs.dead}
            </b>
          </p>
          <p className="flex justify-between">
            {t('users')}
            <b className="figure text-base">
              {data.bidders} / {data.sellers}
            </b>
          </p>
        </section>
      </div>

      <section className="grid gap-3">
        <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t('monitor')}</h2>
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-secondary/60 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t('lot')}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t('price')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('reserve')}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t('bids')}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t('endsIn')}</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.liveAuctions.map((row) => (
                <tr key={row.id} className="border-t">
                  <td className="px-4 py-2.5">
                    <Link href={`/auctions/${row.id}`} className="font-medium hover:text-primary">
                      #{row.lotNumber} {row.title}
                    </Link>
                    <span className="block text-xs text-muted-foreground">
                      {t('leader', { paddle: row.leaderPaddle ?? '—' })} ·{' '}
                      {t('watchers', { count: row.watchers })}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-end figure text-base font-semibold">
                    {formatAED(row.currentPrice ?? row.startingPrice, locale)}
                  </td>
                  <td className="px-4 py-2.5">
                    <ReserveBadge state={row.reserveState} />
                  </td>
                  <td className="px-4 py-2.5 text-end figure text-base">
                    {row.bidCount}
                    <span className="text-xs text-muted-foreground"> / {row.participantCount}</span>
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    <Countdown target={row.endsAt} className="text-base font-semibold" />
                    {row.extensionCount > 0 && (
                      <span className="block text-[11px] text-primary">
                        {t('extended', { count: row.extensionCount })}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => fastForward(row.id)}
                      title={t('fastForwardHint')}
                    >
                      <FastForwardIcon />
                      {t('fastForward')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
