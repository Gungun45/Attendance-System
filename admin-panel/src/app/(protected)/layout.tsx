import { AdminShell } from '@/components/AdminShell';
import { requireAdminUser } from '@/lib/auth/requireAdmin';

export const dynamic = 'force-dynamic';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await requireAdminUser();
  return <AdminShell admin={admin}>{children}</AdminShell>;
}
