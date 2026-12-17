'use client';

import { LockIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import type { Role } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { EmptyState, PageSpinner } from './states';

/** Client-side gate for signed-in areas. The API enforces the same roles on every request. */
export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const t = useTranslations('common');
  const { status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'anonymous') router.replace({ pathname: '/login', query: { next: pathname } });
  }, [status, router, pathname]);

  if (status !== 'authenticated') return <PageSpinner />;
  if (!roles.includes(user.role)) {
    return (
      <div className="container-page py-16">
        <EmptyState
          icon={LockIcon}
          title={t('forbiddenTitle')}
          body={t('forbiddenBody')}
          action={
            <Button variant="outline" asChild>
              <Link href="/">{t('goHome')}</Link>
            </Button>
          }
        />
      </div>
    );
  }
  return children;
}
