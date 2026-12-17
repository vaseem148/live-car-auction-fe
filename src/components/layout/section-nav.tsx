'use client';

import type { LucideIcon } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/utils';

export interface SectionNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

/** Horizontal scrollable tabs on mobile, a vertical list on desktop. */
export function SectionNav({ items, label }: { items: SectionNavItem[]; label: string }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label={label}
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:sticky lg:top-24 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0"
    >
      {items.map(({ href, label: itemLabel, icon: Icon, badge }) => {
        const active =
          pathname === href || (href.split('/').length > 2 && pathname.startsWith(`${href}/`));
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground',
              active && 'bg-secondary text-foreground',
            )}
          >
            <Icon className={cn('size-4', active && 'text-primary')} />
            {itemLabel}
            {!!badge && (
              <span className="ms-auto rounded-full bg-primary px-1.5 text-[11px] font-bold text-primary-foreground">
                {badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
