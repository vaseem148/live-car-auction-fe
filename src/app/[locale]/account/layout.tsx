import { AccountShell } from '@/components/account/account-shell';

export default function AccountLayout({ children }: LayoutProps<'/[locale]/account'>) {
  return <AccountShell>{children}</AccountShell>;
}
