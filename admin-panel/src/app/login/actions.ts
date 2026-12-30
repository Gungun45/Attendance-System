'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export interface LoginActionState {
  error: string | null;
}

export async function signInAdmin(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get('email') ?? '').trim().toLowerCase();
  const password = String(formData.get('password') ?? '');

  if (!email || !password) {
    return { error: 'Enter both your admin email and password.' };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error || !data.user) {
    return {
      error: error?.message || 'Invalid email or password.',
    };
  }

  // Strictly verify admin membership in public.admin_users on the server.
  // Student accounts are immediately signed out and blocked.
  const { data: adminRow, error: roleError } = await supabase
    .from('admin_users')
    .select('user_id, is_active')
    .eq('user_id', data.user.id)
    .eq('is_active', true)
    .maybeSingle();

  if (roleError || !adminRow) {
    await supabase.auth.signOut();
    return {
      error:
        'Access denied. This account does not have active Admin privileges.',
    };
  }

  redirect('/dashboard');
}

export async function signOutAdmin(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect('/login');
}
