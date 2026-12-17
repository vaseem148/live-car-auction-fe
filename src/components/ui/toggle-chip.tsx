'use client';

import { CheckIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** A pill that toggles a boolean filter. */
export function ToggleChip({
  pressed,
  onPressedChange,
  className,
  children,
  ...props
}: Omit<ComponentProps<'button'>, 'onClick'> & {
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        'inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none',
        pressed
          ? 'border-primary bg-primary text-primary-foreground'
          : 'bg-card hover:bg-secondary',
        className,
      )}
      {...props}
    >
      {pressed && <CheckIcon className="size-3.5" />}
      {children}
    </button>
  );
}
