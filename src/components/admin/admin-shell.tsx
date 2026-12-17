'use client';

import {
  ActivityIcon,
  ClipboardCheckIcon,
  HandCoinsIcon,
  ShieldAlertIcon,
  UsersIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { SectionNav } from '@/components/layout/section-nav';
import { RequireRole } from '@/components/states/require-role';
import { useAdminOverview } from '@/lib/queries';

function Nav() {
  const t = useTranslations('admin.nav');
  const { data } = useAdminOverview();
  return (
    <SectionNav
      label={t('label')}
      items={[
        { href: '/admin', label: t('overview'), icon: ActivityIcon },
        {
          href: '/admin/review',
          label: t('review'),
          icon: ClipboardCheckIcon,
          badge: data?.pendingReview,
        },
        {
          href: '/admin/settlement',
          label: t('settlement'),
          icon: HandCoinsIcon,
          badge: data?.awaitingSettlement,
        },
        { href: '/admin/fraud', label: t('fraud'), icon: ShieldAlertIcon, badge: data?.openFlags },
        { href: '/admin/users', label: t('users'), icon: UsersIcon },
      ]}
    />
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <RequireRole roles={['admin']}>
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[220px_minmax(0,1fr)]">
        <Nav />
        <div className="min-w-0">{children}</div>
      </div>
    </RequireRole>
  );
}
