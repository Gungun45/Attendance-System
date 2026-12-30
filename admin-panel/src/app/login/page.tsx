import { redirect } from 'next/navigation';
import { ScanFace, ShieldCheck } from 'lucide-react';
import { LoginForm } from '@/components/LoginForm';
import { getServerAuthState } from '@/lib/auth/requireAdmin';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const auth = await getServerAuthState();

  if (auth.status === 'authenticated_admin') {
    redirect('/dashboard');
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f7fb] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1664e8] text-white">
            <ScanFace className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            <span className="text-[#1664e8]">Face</span>Sync Admin
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in with an authorized administrator account.
          </p>
        </div>

        <LoginForm />

        <div className="mt-6 flex items-start gap-2 rounded-xl border border-blue-100 bg-[#edf4ff] px-3.5 py-3 text-xs text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1664e8]" />
          <span>
            Admin permissions are verified server-side against{' '}
            <code className="font-mono font-semibold text-slate-800">
              public.admin_users
            </code>
            . Student accounts cannot access this dashboard.
          </span>
        </div>
      </div>
    </div>
  );
}
