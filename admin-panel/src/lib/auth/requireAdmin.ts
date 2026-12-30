import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type { AdminProfile, AdminRole } from './adminRoles';

export type ServerAuthState =
  | { status: 'unauthenticated'; admin: null }
  | { status: 'unauthorized'; admin: null; email: string | null }
  | { status: 'authenticated_admin'; admin: AdminProfile };

/**
 * Always validates the session with Supabase Auth (`getUser()`, never `getSession()`)
 * and verifies active admin membership in `public.admin_users` on the server.
 */
export async function getServerAuthState(): Promise<ServerAuthState> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { status: 'unauthenticated', admin: null };
  }

  const { data: adminRow, error: roleError } = await supabase
    .from('admin_users')
    .select('user_id, email, full_name, role, is_active')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (roleError || !adminRow) {
    return {
      status: 'unauthorized',
      admin: null,
      email: user.email ?? null,
    };
  }

  return {
    status: 'authenticated_admin',
    admin: {
      userId: adminRow.user_id as string,
      email: adminRow.email as string,
      fullName: adminRow.full_name as string,
      role: (adminRow.role as AdminRole) ?? 'admin',
      isActive: Boolean(adminRow.is_active),
    },
  };
}

export async function requireAdminUser(): Promise<AdminProfile> {
  const state = await getServerAuthState();

  if (state.status === 'unauthenticated') {
    redirect('/login');
  }

  if (state.status === 'unauthorized') {
    redirect('/unauthorized');
  }

  return state.admin;
}
