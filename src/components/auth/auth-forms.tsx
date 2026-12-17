'use client';

import { GavelIcon, ShieldCheckIcon, StoreIcon, UserIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { type FormEvent, type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { dashboardHref } from '@/components/layout/site-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/label';
import { Segmented } from '@/components/ui/segmented';
import { Link, useRouter } from '@/i18n/navigation';
import type { Role, User } from '@/lib/api/types';
import { useAuth } from '@/lib/auth/auth-provider';
import { useErrorMessage } from '@/lib/errors';

const DEMO_PASSWORD = 'Demo@123';
const DEMO_ACCOUNTS = [
  { key: 'bidder', email: 'bidder@muzayada.demo', icon: GavelIcon },
  { key: 'bidder2', email: 'bidder2@muzayada.demo', icon: UserIcon },
  { key: 'seller', email: 'seller@muzayada.demo', icon: StoreIcon },
  { key: 'admin', email: 'admin@muzayada.demo', icon: ShieldCheckIcon },
] as const;

function usePostAuthRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  return (user: User) => {
    const next = searchParams.get('next');
    const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : null;
    router.replace(safe ?? (user.role === 'bidder' ? '/auctions' : dashboardHref(user.role)));
  };
}

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="container-page grid min-h-[calc(100dvh-4rem)] place-items-center py-12">
      <div className="grid w-full max-w-md gap-6">
        <div className="grid gap-2 text-center">
          <h1 className="font-display text-5xl font-bold tracking-wide uppercase">{title}</h1>
          <p className="text-muted-foreground">{subtitle}</p>
        </div>
        <div className="grid gap-6 rounded-2xl border bg-card p-6">{children}</div>
      </div>
    </div>
  );
}

export function LoginForm() {
  const t = useTranslations('auth');
  const { login } = useAuth();
  const redirect = usePostAuthRedirect();
  const errorMessage = useErrorMessage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<string | null>(null);

  const signIn = async (address: string, secret: string, key: string) => {
    setPending(key);
    try {
      const user = await login(address, secret);
      toast.success(t('welcome', { name: user.name.split(' ')[0] }));
      redirect(user);
    } catch (error) {
      toast.error(errorMessage(error));
      setPending(null);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void signIn(email, password, 'form');
  };

  return (
    <AuthShell title={t('loginTitle')} subtitle={t('loginSubtitle')}>
      <div className="grid gap-3">
        <p className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          {t('demoTitle')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {DEMO_ACCOUNTS.map(({ key, email: address, icon: Icon }) => (
            <Button
              key={key}
              variant="outline"
              className="h-auto justify-start gap-3 rounded-xl px-3 py-2.5 text-start"
              disabled={pending !== null}
              onClick={() => void signIn(address, DEMO_PASSWORD, key)}
            >
              <Icon className="text-primary" />
              <span className="grid min-w-0">
                <span className="text-sm font-semibold">{t(`demo.${key}`)}</span>
                <span className="truncate text-[11px] font-normal text-muted-foreground">
                  {address.split('@')[0]}
                </span>
              </span>
            </Button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t('demoHint')}</p>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {t('or')}
        <span className="h-px flex-1 bg-border" />
      </div>
      <form className="grid gap-4" onSubmit={onSubmit}>
        <Field label={t('email')} htmlFor="email">
          <Input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <Field label={t('password')} htmlFor="password">
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>
        <Button type="submit" size="lg" disabled={pending !== null}>
          {pending === 'form' ? t('signingIn') : t('login')}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t('noAccount')}{' '}
        <Link href="/register" className="font-semibold text-primary hover:underline">
          {t('register')}
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterForm() {
  const t = useTranslations('auth');
  const { register } = useAuth();
  const redirect = usePostAuthRedirect();
  const errorMessage = useErrorMessage();
  const [role, setRole] = useState<Exclude<Role, 'admin'>>('bidder');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    companyName: '',
  });
  const [pending, setPending] = useState(false);
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setPending(true);
    try {
      const user = await register({
        role,
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone || undefined,
        companyName: role === 'seller' ? form.companyName || undefined : undefined,
      });
      toast.success(t('welcome', { name: user.name.split(' ')[0] }));
      redirect(user);
    } catch (error) {
      toast.error(errorMessage(error));
      setPending(false);
    }
  };

  return (
    <AuthShell title={t('registerTitle')} subtitle={t('registerSubtitle')}>
      <form className="grid gap-4" onSubmit={(event) => void onSubmit(event)}>
        <Segmented
          label={t('accountType')}
          value={role}
          onChange={setRole}
          className="w-full [&>button]:flex-1"
          options={[
            { value: 'bidder', label: t('asBidder') },
            { value: 'seller', label: t('asSeller') },
          ]}
        />
        <Field label={t('name')} htmlFor="name">
          <Input
            id="name"
            required
            minLength={2}
            value={form.name}
            onChange={set('name')}
            autoComplete="name"
          />
        </Field>
        <Field label={t('email')} htmlFor="email">
          <Input
            id="email"
            type="email"
            required
            value={form.email}
            onChange={set('email')}
            autoComplete="email"
          />
        </Field>
        <Field label={t('password')} htmlFor="password" hint={t('passwordHint')}>
          <Input
            id="password"
            type="password"
            required
            minLength={8}
            value={form.password}
            onChange={set('password')}
            autoComplete="new-password"
          />
        </Field>
        {role === 'seller' && (
          <Field label={t('company')} htmlFor="company">
            <Input
              id="company"
              value={form.companyName}
              onChange={set('companyName')}
              autoComplete="organization"
            />
          </Field>
        )}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t('creating') : t('createAccount')}
        </Button>
      </form>
      <p className="text-center text-sm text-muted-foreground">
        {t('haveAccount')}{' '}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          {t('login')}
        </Link>
      </p>
    </AuthShell>
  );
}
