'use client';

import { BellIcon, EyeIcon, GavelIcon, ReceiptIcon, WalletIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { SectionNav } from '@/components/layout/section-nav';
import { RequireRole } from '@/components/states/require-role';
import { useMeSummary } from '@/lib/queries';

function Nav() {
  const t = useTranslations('account.nav');
  const { data } = useMeSummary();
  return (
    <SectionNav
      label={t('label')}
      items={[
        { href: '/account', label: t('overview'), icon: GavelIcon },
        { href: '/account/watchlist', label: t('watchlist'), icon: EyeIcon },
        { href: '/account/wallet', label: t('wallet'), icon: WalletIcon },
        {
          href: '/account/invoices',
          label: t('invoices'),
          icon: ReceiptIcon,
          badge: data?.unpaidInvoices,
        },
        {
          href: '/account/notifications',
          label: t('notifications'),
          icon: BellIcon,
          badge: data?.unreadNotifications,
        },
      ]}
    />
  );
}

export function AccountShell({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={['bidder']}>
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Nav />
        <div className="min-w-0">{children}</div>
      </div>
    </RequireRole>
  );
}
