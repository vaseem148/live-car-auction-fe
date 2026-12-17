'use client';

import { CarFrontIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Image, { type ImageLoaderProps } from 'next/image';
import { cn } from '@/lib/utils';

/** Unsplash resizes on its CDN, so we ask it for the width the browser needs. */
function unsplashLoader({ src, width, quality }: ImageLoaderProps): string {
  const url = new URL(src);
  url.searchParams.set('w', String(width));
  url.searchParams.set('q', String(quality ?? 75));
  url.searchParams.set('auto', 'format');
  return url.toString();
}

export function CarImage({
  src,
  alt,
  sizes,
  priority,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (!src) return <PhotoPlaceholder alt={alt} className={className} />;
  const remote = src.startsWith('https://images.unsplash.com/');
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      loader={remote ? unsplashLoader : undefined}
      unoptimized={!remote}
      className={cn('object-cover', className)}
    />
  );
}

/** Lots whose photos are still being taken at inspection. */
function PhotoPlaceholder({ alt, className }: { alt: string; className?: string }) {
  const t = useTranslations('card');
  return (
    <div
      className={cn(
        'grid size-full place-items-center bg-[radial-gradient(circle_at_30%_20%,oklch(0.3_0.02_265),oklch(0.18_0.01_265))]',
        className,
      )}
      role="img"
      aria-label={alt}
    >
      <div className="grid justify-items-center gap-2 text-muted-foreground/70">
        <CarFrontIcon className="size-12" strokeWidth={1.2} />
        <span className="text-xs tracking-wider uppercase">{t('photosPending')}</span>
      </div>
    </div>
  );
}
