import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@env';
import { AppError } from '../../utils';
import { mmkvStorage } from '../storage/mmkvStorage';

const supabaseMmkvStorage = {
  getItem: (key: string): string | null => {
    return mmkvStorage.getString(key) ?? null;
  },
  setItem: (key: string, value: string): void => {
    mmkvStorage.setString(key, value);
  },
  removeItem: (key: string): void => {
    mmkvStorage.remove(key);
  },
};

let cachedClient: SupabaseClient | null = null;

export function getSupabaseConfig(): { url: string; publishableKey: string } {
  const rawUrl = (SUPABASE_URL ?? '').trim();
  const url = rawUrl.replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
  const publishableKey = (SUPABASE_PUBLISHABLE_KEY ?? '').trim();

  if (!url || !publishableKey) {
    throw new AppError(
      'API_NOT_CONFIGURED',
      'Missing SUPABASE_URL or SUPABASE_PUBLISHABLE_KEY in .env. Add both public keys and restart Metro with --reset-cache.',
    );
  }

  return { url, publishableKey };
}

export function getSupabaseClient(): SupabaseClient {
  if (cachedClient) {
    return cachedClient;
  }

  const { url, publishableKey } = getSupabaseConfig();
  cachedClient = createClient(url, publishableKey, {
    auth: {
      storage: supabaseMmkvStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return cachedClient;
}
