export interface PublicSupabaseEnv {
  url: string;
  publishableKey: string;
}

/**
 * Reads only public Supabase environment variables.
 * Never read or expose service_role / secret keys in client-accessible helpers.
 */
export function getPublicSupabaseEnv(): PublicSupabaseEnv {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? '';
  const url = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

  if (!url || !publishableKey) {
    throw new Error(
      'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in admin-panel/.env.local',
    );
  }

  return { url, publishableKey };
}
