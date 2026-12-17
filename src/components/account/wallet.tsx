'use client';

import { LockIcon, UnlockIcon, WalletIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type FormEvent, useState } from 'react';
import { toast } from 'sonner';
import { ErrorState, PageHeader, RowsSkeleton, StatTile } from '@/components/states/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ToggleChip } from '@/components/ui/toggle-chip';
import type { CardIn } from '@/lib/api/types';
import { useErrorMessage } from '@/lib/errors';
import { formatAED, formatDateTime } from '@/lib/format';
import { useCreateDeposit, useDeposits, useReleaseDeposit } from '@/lib/queries';
import { CardFields, EMPTY_CARD } from './card-fields';

const UNITS = [1, 2, 4, 10, 20];

export function WalletView() {
  const t = useTranslations('wallet');
  const tc = useTranslations('common');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { data, isPending, isError, refetch } = useDeposits();
  const create = useCreateDeposit();
  const release = useReleaseDeposit();
  const [units, setUnits] = useState(2);
  const [card, setCard] = useState<CardIn>(EMPTY_CARD);

  if (isPending) return <RowsSkeleton rows={5} />;
  if (isError) {
    return (
      <ErrorState
        title={tc('errorTitle')}
        action={
          <Button variant="outline" onClick={() => void refetch()}>
            {tc('retry')}
          </Button>
        }
      />
    );
  }

  const amount = data.depositUnit * units;
  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      await create.mutateAsync({
        amount,
        card: { ...card, number: card.number.replace(/\s/g, '') },
      });
      toast.success(t('deposited', { value: formatAED(amount, locale) }));
      setCard(EMPTY_CARD);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <div className="grid gap-8">
      <PageHeader title={t('title')} subtitle={t('subtitle', { multiplier: data.multiplier })} />
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatTile label={t('held')} value={formatAED(data.held, locale, { compact: true })} />
        <StatTile
          label={t('buyingPower')}
          value={formatAED(data.buyingPower, locale, { compact: true })}
          tone="primary"
        />
        <StatTile
          label={t('exposure')}
          value={formatAED(data.exposure, locale, { compact: true })}
          hint={t('exposureHint')}
        />
        <StatTile
          label={t('available')}
          value={formatAED(data.available, locale, { compact: true })}
          tone="success"
        />
      </div>

      <form
        onSubmit={(event) => void onSubmit(event)}
        className="grid gap-5 rounded-2xl border bg-card p-5 lg:grid-cols-2"
      >
        <div className="grid content-start gap-4">
          <h2 className="font-display text-2xl font-bold tracking-wide uppercase">
            {t('addTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">
            {t('addBody', {
              unit: formatAED(data.depositUnit, locale),
              power: formatAED(data.depositUnit * data.multiplier, locale),
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            {UNITS.map((value) => (
              <ToggleChip
                key={value}
                pressed={units === value}
                onPressedChange={() => setUnits(value)}
              >
                {formatAED(data.depositUnit * value, locale)}
              </ToggleChip>
            ))}
          </div>
          <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm">
            {t('unlocks', {
              amount: formatAED(amount, locale),
              power: formatAED(amount * data.multiplier, locale),
            })}
          </p>
        </div>
        <div className="grid content-start gap-4">
          <CardFields value={card} onChange={setCard} idPrefix="deposit" />
          <Button type="submit" size="lg" disabled={create.isPending}>
            <WalletIcon />
            {create.isPending ? t('processing') : t('hold', { value: formatAED(amount, locale) })}
          </Button>
        </div>
      </form>

      <section className="grid gap-3">
        <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t('deposits')}</h2>
        {data.deposits.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t('noDeposits')}</p>
        ) : (
          <ul className="grid gap-2">
            {data.deposits.map((deposit) => (
              <li
                key={deposit.id}
                className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3"
              >
                {deposit.status === 'held' ? (
                  <LockIcon className="size-4 text-primary" />
                ) : (
                  <UnlockIcon className="size-4 text-muted-foreground" />
                )}
                <span className="figure text-xl font-bold">
                  {formatAED(deposit.amount, locale)}
                </span>
                <Badge variant={deposit.status === 'held' ? 'accent' : 'secondary'}>
                  {t(`status.${deposit.status}`)}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  •••• {deposit.cardLast4} · {formatDateTime(deposit.createdAt, locale)}
                </span>
                {deposit.status === 'held' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ms-auto"
                    disabled={release.isPending}
                    onClick={() =>
                      release.mutate(deposit.id, {
                        onSuccess: () => toast.success(t('released')),
                        onError: (error) => toast.error(errorMessage(error)),
                      })
                    }
                  >
                    {t('release')}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="grid gap-3">
        <h2 className="font-display text-2xl font-bold tracking-wide uppercase">{t('ledger')}</h2>
        <div className="overflow-hidden rounded-2xl border">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t('when')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('entry')}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t('amount')}</th>
              </tr>
            </thead>
            <tbody>
              {data.ledger.map((entry) => (
                <tr key={entry.id} className="border-t">
                  <td className="px-4 py-2.5 whitespace-nowrap text-muted-foreground">
                    {formatDateTime(entry.createdAt, locale, { dateStyle: 'medium' })}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="font-medium">{t(`entries.${entry.entryType}`)}</span>
                    <span className="block text-xs text-muted-foreground">{entry.memo}</span>
                  </td>
                  <td className="px-4 py-2.5 text-end figure text-base font-semibold">
                    {formatAED(entry.amount, locale)}
                  </td>
                </tr>
              ))}
              {data.ledger.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                    {t('noLedger')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
