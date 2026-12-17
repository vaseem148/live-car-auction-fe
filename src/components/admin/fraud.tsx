'use client';

import { RadarIcon, ShieldAlertIcon, ShieldCheckIcon, ShieldXIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { EmptyState, PageHeader, RowsSkeleton } from '@/components/states/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import type { FlagStatus } from '@/lib/api/types';
import { useErrorMessage } from '@/lib/errors';
import { formatDateTime } from '@/lib/format';
import { useAdminAction, useFraudFlags } from '@/lib/queries';
import { cn } from '@/lib/utils';

function ScoreBar({ label, value }: { label: string; value: number }) {
  const pct = Math.round(value * 100);
  return (
    <div className="grid gap-1">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{label}</span>
        <span className="figure text-sm font-semibold text-foreground">{pct}</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className={cn(
            'h-full rounded-full',
            pct >= 70 ? 'bg-destructive' : pct >= 50 ? 'bg-warning' : 'bg-primary',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function FraudQueue() {
  const t = useTranslations('admin.fraud');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const [status, setStatus] = useState<FlagStatus | 'all'>('open');
  const { data, isPending } = useFraudFlags(status);
  const action = useAdminAction();

  const review = (id: string, decision: 'confirm' | 'dismiss') =>
    action.mutate(
      { path: `/admin/fraud/flags/${id}/review`, body: { decision } },
      {
        onSuccess: () => toast.success(t(decision === 'confirm' ? 'confirmed' : 'dismissed')),
        onError: (e) => toast.error(errorMessage(e)),
      },
    );

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        action={
          <Button
            variant="outline"
            disabled={action.isPending}
            onClick={() =>
              action.mutate(
                { path: '/admin/fraud/scan' },
                {
                  onSuccess: () => toast.success(t('scanned')),
                  onError: (e) => toast.error(errorMessage(e)),
                },
              )
            }
          >
            <RadarIcon />
            {t('scan')}
          </Button>
        }
      />
      <Segmented
        label={t('filter')}
        value={status}
        onChange={setStatus}
        options={(['open', 'confirmed', 'dismissed', 'all'] as const).map((value) => ({
          value,
          label: t(`status.${value}`),
        }))}
        className="justify-self-start"
      />
      {isPending ? (
        <RowsSkeleton />
      ) : !data?.length ? (
        <EmptyState icon={ShieldCheckIcon} title={t('empty')} />
      ) : (
        <ul className="grid gap-4">
          {data.map((flag) => (
            <li
              key={flag.id}
              className="grid gap-4 rounded-2xl border bg-card p-5 lg:grid-cols-[minmax(0,1fr)_240px]"
            >
              <div className="grid content-start gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <ShieldAlertIcon
                    className={cn(
                      'size-5',
                      flag.risk === 'high' ? 'text-destructive' : 'text-warning',
                    )}
                  />
                  <p className="font-semibold">{flag.user.name}</p>
                  <span className="text-xs text-muted-foreground">{flag.user.email}</span>
                  <Badge variant={flag.risk === 'high' ? 'destructive' : 'warning'}>
                    {t(`risk.${flag.risk}`)}
                  </Badge>
                  {flag.user.status === 'suspended' && (
                    <Badge variant="secondary">{t('suspended')}</Badge>
                  )}
                </div>
                <ul className="grid gap-1.5 text-sm">
                  {flag.reasons.map((reason) => (
                    <li key={reason} className="flex gap-2">
                      <span className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" />
                      {reason}
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground">
                  {t('meta', {
                    model: flag.modelVersion,
                    date: formatDateTime(flag.updatedAt, locale),
                  })}
                  {flag.sellerName ? ` · ${t('seller', { name: flag.sellerName })}` : ''}
                </p>
              </div>
              <div className="grid content-start gap-3">
                <ScoreBar label={t('score')} value={flag.score} />
                <ScoreBar label={t('rules')} value={flag.ruleScore} />
                <ScoreBar label={t('anomaly')} value={flag.anomalyScore} />
                {flag.status === 'open' ? (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={action.isPending}
                      onClick={() => review(flag.id, 'confirm')}
                    >
                      <ShieldXIcon />
                      {t('confirm')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={action.isPending}
                      onClick={() => review(flag.id, 'dismiss')}
                    >
                      {t('dismiss')}
                    </Button>
                  </div>
                ) : (
                  <Badge variant="secondary" className="justify-self-start">
                    {t(`status.${flag.status}`)}
                  </Badge>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
