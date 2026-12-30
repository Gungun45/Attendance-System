import { getPublicSupabaseEnv } from './env';
import { createSupabaseServerClient } from './server';
import { EXISTING_TABLES, type ExistingTableName } from './types';

export interface TableCheckResult {
  table: ExistingTableName;
  reachable: boolean;
  rlsProtectedCount: number | null;
  statusNote: string;
}

export interface SupabaseHealthReport {
  connected: boolean;
  projectUrl: string | null;
  authReachable: boolean;
  emailAuthEnabled: boolean;
  checkedAt: string;
  error: string | null;
  tables: TableCheckResult[];
}

/**
 * Verifies live Supabase Auth and PostgREST connectivity using only the
 * publishable key. Because Admin Auth is built in Phase 2, RLS keeps student
 * rows hidden (`count: 0`) during Phase 1 unauthenticated checks.
 */
export async function checkSupabaseConnection(): Promise<SupabaseHealthReport> {
  const checkedAt = new Date().toISOString();

  let projectUrl: string;
  let publishableKey: string;
  try {
    const env = getPublicSupabaseEnv();
    projectUrl = env.url;
    publishableKey = env.publishableKey;
  } catch (error) {
    return {
      connected: false,
      projectUrl: null,
      authReachable: false,
      emailAuthEnabled: false,
      checkedAt,
      error:
        error instanceof Error
          ? error.message
          : 'Supabase environment variables are missing.',
      tables: [],
    };
  }

  let authReachable = false;
  let emailAuthEnabled = false;
  let authError: string | null = null;

  try {
    const response = await fetch(`${projectUrl}/auth/v1/settings`, {
      headers: { apikey: publishableKey },
      cache: 'no-store',
    });

    if (response.ok) {
      const settings = (await response.json()) as {
        external?: { email?: boolean };
      };
      authReachable = true;
      emailAuthEnabled = Boolean(settings.external?.email);
    } else {
      authError = `Supabase Auth returned HTTP ${response.status}`;
    }
  } catch (error) {
    authError =
      error instanceof Error
        ? error.message
        : 'Unable to reach Supabase Auth endpoint.';
  }

  const supabase = await createSupabaseServerClient();

  const tables: TableCheckResult[] = await Promise.all(
    EXISTING_TABLES.map(async table => {
      const { count, error } = await supabase
        .from(table)
        .select('id', { count: 'exact', head: true });

      if (error) {
        return {
          table,
          reachable: false,
          rlsProtectedCount: null,
          statusNote: error.message,
        };
      }

      return {
        table,
        reachable: true,
        rlsProtectedCount: count ?? 0,
        statusNote: 'API reachable • RLS active',
      };
    }),
  );

  const allTablesReachable = tables.every(t => t.reachable);

  return {
    connected: authReachable && allTablesReachable,
    projectUrl,
    authReachable,
    emailAuthEnabled,
    checkedAt,
    error: authError,
    tables,
  };
}
