import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Logo } from './logo';

export async function SiteFooter({ locale }: { locale: string }) {
  const t = await getTranslations({ locale: locale as 'en' | 'ar', namespace: 'footer' });
  return (
    <footer className="mt-20 border-t">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[1.5fr_1fr_1fr]">
        <div className="grid content-start gap-3">
          <Logo />
          <p className="max-w-sm text-sm text-muted-foreground">{t('tagline')}</p>
        </div>
        <div className="grid content-start gap-2 text-sm">
          <p className="font-semibold">{t('marketplace')}</p>
          <Link href="/auctions" className="text-muted-foreground hover:text-foreground">
            {t('live')}
          </Link>
          <Link
            href={{ pathname: '/auctions', query: { tab: 'upcoming' } }}
            className="text-muted-foreground hover:text-foreground"
          >
            {t('upcoming')}
          </Link>
          <Link
            href={{ pathname: '/auctions', query: { tab: 'ended' } }}
            className="text-muted-foreground hover:text-foreground"
          >
            {t('results')}
          </Link>
        </div>
        <div className="grid content-start gap-2 text-sm">
          <p className="font-semibold">{t('about')}</p>
          <p className="text-muted-foreground">{t('demoNote')}</p>
          <p className="text-muted-foreground">{t('photos')}</p>
        </div>
      </div>
      <div className="border-t">
        <p className="container-page py-5 text-xs text-muted-foreground">{t('copyright')}</p>
      </div>
    </footer>
  );
}
