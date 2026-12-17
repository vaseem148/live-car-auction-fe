'use client';

import { SearchIcon } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader, RowsSkeleton } from '@/components/states/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, NativeSelect } from '@/components/ui/input';
import type { Role } from '@/lib/api/types';
import { useErrorMessage } from '@/lib/errors';
import { formatAED, formatDateTime } from '@/lib/format';
import { useAdminAction, useAdminUsers } from '@/lib/queries';

export function UsersView() {
  const t = useTranslations('admin.users');
  const locale = useLocale();
  const errorMessage = useErrorMessage();
  const [role, setRole] = useState<Role | 'all'>('all');
  const [q, setQ] = useState('');
  const { data, isPending } = useAdminUsers(role, q);
  const action = useAdminAction();

  return (
    <div className="grid gap-6">
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <div className="flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">{t('search')}</span>
          <SearchIcon className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('search')}
            className="ps-9"
          />
        </label>
        <NativeSelect
          aria-label={t('role')}
          value={role}
          onChange={(e) => setRole(e.target.value as Role | 'all')}
          className="w-44"
        >
          {(['all', 'bidder', 'seller', 'admin'] as const).map((value) => (
            <option key={value} value={value}>
              {t(`roles.${value}`)}
            </option>
          ))}
        </NativeSelect>
      </div>
      {isPending ? (
        <RowsSkeleton />
      ) : (
        <div className="overflow-x-auto rounded-2xl border">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-secondary/60 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-2.5 text-start font-medium">{t('user')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('role')}</th>
                <th className="px-4 py-2.5 text-end font-medium">{t('deposit')}</th>
                <th className="px-4 py-2.5 text-start font-medium">{t('joined')}</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {data?.map((u) => (
                <tr key={u.id} className="border-t">
                  <td className="px-4 py-2.5">
                    <span className="font-medium">{u.name}</span>
                    {u.isBot && (
                      <Badge variant="secondary" className="ms-2">
                        {t('bot')}
                      </Badge>
                    )}
                    {u.openFlags > 0 && (
                      <Badge variant="destructive" className="ms-2">
                        {t('flagged')}
                      </Badge>
                    )}
                    <span className="block text-xs text-muted-foreground">
                      {u.email}
                      {u.companyName ? ` · ${u.companyName}` : ''}
                    </span>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant="outline">{t(`roles.${u.role}`)}</Badge>
                    {u.status === 'suspended' && (
                      <Badge variant="destructive" className="ms-1.5">
                        {t('suspended')}
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-end figure text-base">
                    {u.heldDeposit ? formatAED(u.heldDeposit, locale) : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">
                    {formatDateTime(u.createdAt, locale, { dateStyle: 'medium' })}
                  </td>
                  <td className="px-4 py-2.5 text-end">
                    {u.role !== 'admin' && (
                      <Button
                        size="sm"
                        variant={u.status === 'active' ? 'outline' : 'default'}
                        disabled={action.isPending}
                        onClick={() =>
                          action.mutate(
                            {
                              path: `/admin/users/${u.id}/${u.status === 'active' ? 'suspend' : 'reactivate'}`,
                            },
                            {
                              onSuccess: () => toast.success(t('updated')),
                              onError: (e) => toast.error(errorMessage(e)),
                            },
                          )
                        }
                      >
                        {u.status === 'active' ? t('suspend') : t('reactivate')}
                      </Button>
                    )}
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
