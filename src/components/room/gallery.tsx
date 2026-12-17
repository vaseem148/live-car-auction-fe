'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CarImage } from '@/components/auctions/car-image';
import { cn } from '@/lib/utils';

export function Gallery({ images, title }: { images: string[]; title: string }) {
  const t = useTranslations('room');
  const [index, setIndex] = useState(0);
  const current = images[index] ?? null;

  return (
    <div className="grid gap-3">
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border bg-card">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={current ?? 'none'}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <CarImage src={current} alt={title} priority sizes="(min-width: 1024px) 60vw, 100vw" />
          </motion.div>
        </AnimatePresence>
        {images.length > 1 && (
          <span
            dir="ltr"
            className="absolute end-3 bottom-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white backdrop-blur"
          >
            {t('photoCount', { current: index + 1, total: images.length })}
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t('showPhoto', { number: i + 1 })}
              aria-current={i === index}
              className={cn(
                'relative aspect-[4/3] w-24 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 border-transparent opacity-70 transition hover:opacity-100',
                i === index && 'border-primary opacity-100',
              )}
            >
              <CarImage src={src} alt="" sizes="96px" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
