import { AdminShell } from '@/components/admin/admin-shell';

export default function AdminLayout({ children }: LayoutProps<'/[locale]/admin'>) {
  return <AdminShell>{children}</AdminShell>;
}
