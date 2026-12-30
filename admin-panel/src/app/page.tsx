import { redirect } from 'next/navigation';
import { getServerAuthState } from '@/lib/auth/requireAdmin';

export const dynamic = 'force-dynamic';

export default async function RootPage() {
  const auth = await getServerAuthState();

  if (auth.status === 'authenticated_admin') {
    redirect('/dashboard');
  }

  if (auth.status === 'unauthorized') {
    redirect('/unauthorized');
  }

  redirect('/login');
}
