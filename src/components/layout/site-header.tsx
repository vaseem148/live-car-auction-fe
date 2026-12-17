'use client';

import {
  BellIcon,
  GavelIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  MenuIcon,
  ShieldCheckIcon,
  StoreIcon,
  UserIcon,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import type { Role } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { useMeSummary } from '@/lib/queries';
import { useSocketStatus } from '@/lib/realtime/hooks';
import { cn } from '@/lib/utils';
import { LiveDot } from './live-dot';
import { LocaleSwitcher } from './locale-switcher';
import { Logo } from './logo';

type NavKey = 'auctions' | 'sell' | 'account' | 'admin';

function navFor(role: Role | undefined): { key: NavKey; href: string }[] {
  const items: { key: NavKey; href: string }[] = [{ key: 'auctions', href: '/auctions' }];
  if (role === 'seller') items.push({ key: 'sell', href: '/seller' });
  if (role === 'bidder') items.push({ key: 'account', href: '/account' });
  if (role === 'admin') items.push({ key: 'admin', href: '/admin' });
  return items;
}

export const dashboardHref = (role: Role) =>
  role === 'admin' ? '/admin' : role === 'seller' ? '/seller' : '/account';

function ConnectionBadge() {
  const t = useTranslations('nav');
  const status = useSocketStatus();
  if (status === 'idle') return null;
  const live = status === 'open';
  return (
    <span
      className="hidden items-center gap-2 rounded-full border px-2.5 py-1 text-xs text-muted-foreground lg:inline-flex"
      title={live ? t('connected') : t('reconnecting')}
    >
      <LiveDot tone={live ? 'success' : 'muted'} />
      {live ? t('connected') : t('reconnecting')}
    </span>
  );
}

function NotificationBell() {
  const t = useTranslations('nav');
  const { data } = useMeSummary();
  const unread = data?.unreadNotifications ?? 0;
  return (
    <Button variant="ghost" size="icon" asChild>
      <Link href="/account/notifications" aria-label={t('notifications')} className="relative">
        <BellIcon />
        {unread > 0 && (
          <span className="absolute -end-0.5 -top-0.5 grid min-w-4.5 place-items-center rounded-full bg-primary px-1 text-[10px] leading-4.5 font-bold text-primary-foreground">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Link>
    </Button>
  );
}

export function SiteHeader() {
  const t = useTranslations('nav');
  const { status, user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const items = navFor(user?.role);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const signOut = async () => {
    await logout();
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-lg">
      <div className="container-page flex h-16 items-center gap-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label={t('main')}>
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                'rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
                isActive(item.href) && 'bg-secondary text-foreground',
              )}
            >
              {t(item.key)}
            </Link>
          ))}
        </nav>
        <div className="ms-auto flex items-center gap-1.5">
          <div className="hidden sm:block">
            <ConnectionBadge />
          </div>
          <Suspense>
            <LocaleSwitcher />
          </Suspense>
          {status === 'authenticated' && user.role === 'bidder' && <NotificationBell />}
          {status === 'authenticated' ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2" aria-label={user.name}>
                  <UserIcon className="size-4" />
                  <span className="hidden max-w-28 truncate sm:inline">
                    {user.name.split(' ')[0]}
                  </span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <span className="block truncate">{user.name}</span>
                  <span className="block truncate text-xs font-normal text-muted-foreground">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={dashboardHref(user.role)}>
                    <LayoutDashboardIcon className="size-4" />
                    {t('dashboard')}
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOutIcon className="size-4" />
                  {t('logout')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : status === 'anonymous' ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link href="/login">{t('login')}</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/register">{t('register')}</Link>
              </Button>
            </div>
          ) : null}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label={t('menu')}>
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent closeLabel={t('close')}>
              <SheetTitle className="font-display text-2xl font-bold uppercase">
                {t('menu')}
              </SheetTitle>
              <nav className="grid gap-1" aria-label={t('main')}>
                {items.map((item) => {
                  const Icon =
                    item.key === 'auctions'
                      ? GavelIcon
                      : item.key === 'sell'
                        ? StoreIcon
                        : item.key === 'admin'
                          ? ShieldCheckIcon
                          : UserIcon;
                  return (
                    <SheetClose asChild key={item.key}>
                      <Link
                        href={item.href}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 font-medium hover:bg-secondary"
                      >
                        <Icon className="size-4 text-primary" />
                        {t(item.key)}
                      </Link>
                    </SheetClose>
                  );
                })}
                {status === 'anonymous' && (
                  <>
                    <SheetClose asChild>
                      <Link
                        href="/login"
                        className="rounded-xl px-3 py-3 font-medium hover:bg-secondary"
                      >
                        {t('login')}
                      </Link>
                    </SheetClose>
                    <SheetClose asChild>
                      <Link
                        href="/register"
                        className="rounded-xl px-3 py-3 font-medium hover:bg-secondary"
                      >
                        {t('register')}
                      </Link>
                    </SheetClose>
                  </>
                )}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
