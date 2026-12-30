import { ShieldAlert } from 'lucide-react';
import { signOutAdmin } from '@/app/login/actions';
import { getServerAuthState } from '@/lib/auth/requireAdmin';

export const dynamic = 'force-dynamic';

export default async function UnauthorizedPage() {
  const auth = await getServerAuthState();
  const signedInEmail =
    auth.status === 'unauthorized' ? auth.email : auth.admin?.email ?? null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">Access Denied</h1>
        <p className="mt-2 text-sm text-slate-600">
          {signedInEmail
            ? `The account (${signedInEmail}) does not have active administrator permissions.`
            : 'Administrator permissions are required to access this portal.'}
        </p>
        <form action={signOutAdmin} className="mt-6">
          <button
            type="submit"
            className="w-full rounded-xl bg-[#1664e8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0f4ec0]"
          >
            Sign Out &amp; Return to Login
          </button>
        </form>
      </div>
    </div>
  );
}
