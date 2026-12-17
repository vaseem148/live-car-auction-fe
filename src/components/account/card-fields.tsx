'use client';

import { CreditCardIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import type { CardIn } from '@/lib/api/types';

export const EMPTY_CARD: CardIn = { number: '', expiry: '', cvc: '', name: '' };

const groupDigits = (value: string) =>
  value
    .replace(/\D/g, '')
    .slice(0, 19)
    .replace(/(\d{4})(?=\d)/g, '$1 ');

const formatExpiry = (value: string) => {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
};

/** Mock card form. Nothing leaves the demo API; numbers are validated with Luhn server-side. */
export function CardFields({
  value,
  onChange,
  idPrefix,
}: {
  value: CardIn;
  onChange: (card: CardIn) => void;
  idPrefix: string;
}) {
  const t = useTranslations('card');
  return (
    <div className="grid gap-3">
      <Field label={t('number')} htmlFor={`${idPrefix}-number`}>
        <div className="relative">
          <CreditCardIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id={`${idPrefix}-number`}
            inputMode="numeric"
            autoComplete="cc-number"
            dir="ltr"
            placeholder="4242 4242 4242 4242"
            className="ps-9 tabular-nums"
            value={value.number}
            onChange={(event) => onChange({ ...value, number: groupDigits(event.target.value) })}
            required
          />
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('expiry')} htmlFor={`${idPrefix}-expiry`}>
          <Input
            id={`${idPrefix}-expiry`}
            inputMode="numeric"
            autoComplete="cc-exp"
            dir="ltr"
            placeholder="MM/YY"
            value={value.expiry}
            onChange={(event) => onChange({ ...value, expiry: formatExpiry(event.target.value) })}
            required
          />
        </Field>
        <Field label={t('cvc')} htmlFor={`${idPrefix}-cvc`}>
          <Input
            id={`${idPrefix}-cvc`}
            inputMode="numeric"
            autoComplete="cc-csc"
            dir="ltr"
            placeholder="123"
            value={value.cvc}
            onChange={(event) =>
              onChange({ ...value, cvc: event.target.value.replace(/\D/g, '').slice(0, 4) })
            }
            required
          />
        </Field>
      </div>
      <p className="text-xs text-muted-foreground">{t('testHint')}</p>
    </div>
  );
}
