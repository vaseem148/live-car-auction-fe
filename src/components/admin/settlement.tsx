'use client';

import { HandCoinsIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { StatusPill } from '@/components/auctions/badges';
import { EmptyState, PageHeader, RowsSkeleton } from '@/components/states/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { useErrorMessage } from '@/lib/errors';
import { formatAED } from '@/lib/format';
import { useAdminAction, useSettlementQueue } from '@/lib/queries';

export function SettlementQueue() {
  const t = useTranslations('admin.settlement');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const { data, isPending } = useSettlementQueue();
  const action = useAdminAction();

  return (
    <div className="grid gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {isPending ? (
        <RowsSkeleton />
      ) : !data?.length ? (
        <EmptyState icon={HandCoinsIcon} title={t('empty')} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-secondary/60 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t('lot')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('parties')}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t('hammer')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('invoice')}</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.card.id} className="border-t">
                  <td className="px-4 py-3">
                    <Link
                      href={`/auctions/${row.card.id}`}
                      className="font-medium hover:text-primary"
                    >
                      #{row.card.lotNumber} {row.card.title}
                    </Link>
                    <StatusPill
                      status={row.card.status}
                      outcome={row.card.outcome}
                      className="mt-1 text-[10px]"
                    />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {t('seller', { name: row.sellerName })}
                    <br />
                    {row.winnerName ? t('winner', { name: row.winnerName }) : t('noWinner')}
                  </td>
                  <td className="px-4 py-3 text-end figure text-base font-semibold">
                    {formatAED(row.card.hammerPrice, locale)}
                  </td>
                  <td className="px-4 py-3">
                    {row.invoiceNumber ? (
                      <span className="grid gap-1">
                        <span className="text-xs">{row.invoiceNumber}</span>
                        <Badge variant={row.invoiceStatus === 'paid' ? 'success' : 'warning'}>
                          {t(`invoiceStatus.${row.invoiceStatus === 'paid' ? 'paid' : 'unpaid'}`)}
                        </Badge>
                      </span>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end">
                    <Button
                      size="sm"
                      disabled={!row.canSettle || action.isPending}
                      title={row.canSettle ? undefined : t('waiting')}
                      onClick={() =>
                        action.mutate(
                          { path: `/admin/auctions/${row.card.id}/settle` },
                          {
                            onSuccess: () => toast.success(t('settled')),
                            onError: (e) => toast.error(errorMessage(e)),
                          },
                        )
                      }
                    >
                      {t('settle')}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
