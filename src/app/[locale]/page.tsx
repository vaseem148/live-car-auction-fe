import {
  ArrowRightIcon,
  BadgeCheckIcon,
  ClipboardCheckIcon,
  GavelIcon,
  SparklesIcon,
  TimerResetIcon,
  WalletIcon,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import { HeroSpotlight, HeroStats } from '@/components/home/hero-live';
import { LotStrip } from '@/components/home/lot-strip';
import { Button } from '@/components/ui/button';
import { Link } from '@/i18n/navigation';
import { resolveLocale } from '@/i18n/params';

export default async function HomePage({ params }: PageProps<'/[locale]'>) {
  const locale = await resolveLocale(params);
  const t = await getTranslations({ locale, namespace: 'home' });

  const steps = [
    { icon: WalletIcon, key: 'deposit' },
    { icon: GavelIcon, key: 'bid' },
    { icon: TimerResetIcon, key: 'snipe' },
    { icon: BadgeCheckIcon, key: 'collect' },
  ] as const;
  const features = [
    { icon: SparklesIcon, key: 'meter' },
    { icon: ClipboardCheckIcon, key: 'inspection' },
    { icon: TimerResetIcon, key: 'fair' },
  ] as const;

  return (
    <>
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 grid-backdrop [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
        <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative container-page grid items-center gap-10 py-14 md:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div className="grid gap-6">
            <p className="inline-flex items-center gap-2 justify-self-start rounded-full border bg-card/60 px-3 py-1 text-xs font-semibold tracking-[0.18em] text-primary uppercase">
              {t('eyebrow')}
            </p>
            <h1 className="font-display text-6xl leading-[0.9] font-extrabold tracking-wide uppercase sm:text-7xl xl:text-8xl">
              {t('titleTop')}
              <br />
              <span className="text-primary">{t('titleAccent')}</span>
            </h1>
            <p className="max-w-xl text-lg text-muted-foreground">{t('subtitle')}</p>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <Link href="/auctions">
                  {t('ctaBrowse')}
                  <ArrowRightIcon className="rtl:rotate-180" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/register">{t('ctaSell')}</Link>
              </Button>
            </div>
            <HeroStats />
          </div>
          <HeroSpotlight />
        </div>
      </section>

      <section className="container-page grid gap-6 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid gap-1">
            <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
              {t('liveEyebrow')}
            </p>
            <h2 className="font-display text-4xl font-bold tracking-wide uppercase">
              {t('liveTitle')}
            </h2>
          </div>
          <Button variant="ghost" asChild>
            <Link href="/auctions">
              {t('viewAll')}
              <ArrowRightIcon className="rtl:rotate-180" />
            </Link>
          </Button>
        </div>
        <LotStrip tab="live" sort="ending_soon" count={6} />
      </section>

      <section className="border-y bg-card/40">
        <div className="container-page grid gap-8 py-14">
          <h2 className="font-display text-4xl font-bold tracking-wide uppercase">
            {t('howTitle')}
          </h2>
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, key }, index) => (
              <li key={key} className="relative grid gap-3 rounded-2xl border bg-card p-5">
                <span className="absolute end-4 top-3 figure text-5xl font-bold text-secondary">
                  0{index + 1}
                </span>
                <Icon className="size-6 text-primary" />
                <h3 className="font-display text-xl font-bold tracking-wide uppercase">
                  {t(`steps.${key}.title`)}
                </h3>
                <p className="text-sm text-muted-foreground">{t(`steps.${key}.body`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page grid gap-6 py-14">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-display text-4xl font-bold tracking-wide uppercase">
            {t('upcomingTitle')}
          </h2>
          <Button variant="ghost" asChild>
            <Link href={{ pathname: '/auctions', query: { tab: 'upcoming' } }}>
              {t('viewAll')}
              <ArrowRightIcon className="rtl:rotate-180" />
            </Link>
          </Button>
        </div>
        <LotStrip tab="upcoming" sort="starting_soon" count={3} />
      </section>

      <section className="container-page grid gap-4 pb-6 md:grid-cols-3">
        {features.map(({ icon: Icon, key }) => (
          <div key={key} className="grid gap-3 rounded-2xl border bg-card p-6">
            <Icon className="size-6 text-primary" />
            <h3 className="font-display text-2xl font-bold tracking-wide uppercase">
              {t(`features.${key}.title`)}
            </h3>
            <p className="text-sm text-muted-foreground">{t(`features.${key}.body`)}</p>
          </div>
        ))}
      </section>
    </>
  );
}
