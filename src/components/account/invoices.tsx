'use client';

import { CheckCircle2Icon, ReceiptIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { CarImage } from '@/components/auctions/car-image';
import { EmptyState, ErrorState, PageHeader, RowsSkeleton } from '@/components/states/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Link } from '@/i18n/navigation';
import type { CardIn, Invoice } from '@/lib/api/types';
import { useErrorMessage } from '@/lib/errors';
import { formatAED, formatDateTime } from '@/lib/format';
import { useDeposits, useInvoices, usePayInvoice } from '@/lib/queries';
import { CardFields, EMPTY_CARD } from './card-fields';

function Breakdown({ invoice }: { invoice: Invoice }) {
  const t = useTranslations('invoices');
  const locale = useLocale();
  const rows: [string, number, boolean?][] = [
    [t('hammer'), invoice.hammer],
    [t('premium'), invoice.buyerPremium],
    [t('vat'), invoice.vat],
    [t('total'), invoice.total, true],
  ];
  if (invoice.depositApplied) rows.push([t('depositApplied'), -invoice.depositApplied]);
  if (invoice.amountPaid - invoice.depositApplied > 0)
    rows.push([t('paidByCard'), -(invoice.amountPaid - invoice.depositApplied)]);
  rows.push([t('balance'), invoice.balance, true]);
  return (
    <dl className="grid gap-1.5 text-sm">
      {rows.map(([label, value, strong]) => (
        <div
          key={label}
          className={
            strong
              ? 'flex justify-between border-t pt-1.5 font-semibold'
              : 'flex justify-between text-muted-foreground'
          }
        >
          <dt>{label}</dt>
          <dd className="figure text-base">{formatAED(value, locale)}</dd>
        </div>
      ))}
    </dl>
  );
}

function PayDialog({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) {
  const t = useTranslations('invoices');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const pay = usePayInvoice();
  const deposits = useDeposits();
  const [applyDeposit, setApplyDeposit] = useState(true);
  const [card, setCard] = useState<CardIn>(EMPTY_CARD);
  const held = deposits.data?.held ?? 0;
  const cardFilled =
    card.number.replace(/\s/g, '').length >= 12 && card.expiry.length === 5 && card.cvc.length >= 3;

  const submit = async () => {
    try {
      const result = await pay.mutateAsync({
        id: invoice.id,
        applyDeposit,
        card: cardFilled ? { ...card, number: card.number.replace(/\s/g, '') } : undefined,
      });
      if (result.status === 'paid') {
        toast.success(t('paid', { number: invoice.number }));
        onClose();
      } else {
        toast.info(t('partlyPaid', { value: formatAED(result.balance, locale) }));
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('payTitle', { number: invoice.number })}</DialogTitle>
          <DialogDescription>{invoice.title}</DialogDescription>
        </DialogHeader>
        <Breakdown invoice={invoice} />
        {held > 0 && (
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-[var(--primary)]"
              checked={applyDeposit}
              onChange={(event) => setApplyDeposit(event.target.checked)}
            />
            <span>
              {t('applyDeposit', { value: formatAED(held, locale) })}
              <span className="block text-xs text-muted-foreground">{t('applyDepositHint')}</span>
            </span>
          </label>
        )}
        <CardFields value={card} onChange={setCard} idPrefix="pay" />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button
            disabled={pay.isPending || (!cardFilled && !(applyDeposit && held > 0))}
            onClick={() => void submit()}
          >
            {pay.isPending
              ? t('processing')
              : t('payNow', { value: formatAED(invoice.balance, locale) })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function InvoicesView() {
  const t = useTranslations('invoices');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { data, isPending, isError } = useInvoices();
  const [paying, setPaying] = useState<Invoice | null>(null);

  return (
    <div className="grid gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      {isPending ? (
        <RowsSkeleton />
      ) : isError ? (
        <ErrorState title={tc('errorTitle')} />
      ) : data.length === 0 ? (
        <EmptyState icon={ReceiptIcon} title={t('empty')} body={t('emptyBody')} />
      ) : (
        <ul className="grid gap-4">
          {data.map((invoice) => (
            <li
              key={invoice.id}
              className="grid gap-4 rounded-2xl border bg-card p-4 md:grid-cols-[1fr_280px]"
            >
              <div className="flex gap-4">
                <Link
                  href={`/auctions/${invoice.auctionId}`}
                  className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl"
                >
                  <CarImage src={invoice.image} alt="" sizes="112px" />
                </Link>
                <div className="grid content-start gap-1.5">
                  <p className="text-xs text-muted-foreground">
                    {invoice.number} · {t('lot', { number: invoice.lotNumber })}
                  </p>
                  <p className="font-semibold">{invoice.title}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        invoice.status === 'paid'
                          ? 'success'
                          : invoice.status === 'void'
                            ? 'secondary'
                            : 'warning'
                      }
                    >
                      {t(`status.${invoice.status}`)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {invoice.status === 'paid' && invoice.paidAt
                        ? t('paidOn', {
                            date: formatDateTime(invoice.paidAt, locale, { dateStyle: 'medium' }),
                          })
                        : t('dueOn', {
                            date: formatDateTime(invoice.dueAt, locale, { dateStyle: 'medium' }),
                          })}
                    </span>
                  </div>
                  {invoice.payments.length > 0 && (
                    <ul className="grid gap-0.5 pt-1 text-xs text-muted-foreground">
                      {invoice.payments.map((payment) => (
                        <li key={payment.id} className="flex items-center gap-1.5">
                          <CheckCircle2Icon className="size-3.5 text-success" />
                          {t(`method.${payment.method === 'deposit' ? 'deposit' : 'card'}`, {
                            last4: payment.cardLast4 ?? '',
                          })}
                          {' · '}
                          {formatAED(payment.amount, locale)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
              <div className="grid content-start gap-3">
                <Breakdown invoice={invoice} />
                {invoice.status === 'issued' && invoice.balance > 0 && invoice.role === 'buyer' && (
                  <Button onClick={() => setPaying(invoice)}>{t('pay')}</Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {paying && <PayDialog invoice={paying} onClose={() => setPaying(null)} />}
    </div>
  );
}
