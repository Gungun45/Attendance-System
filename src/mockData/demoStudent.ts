import type { StudentProfile } from '../types';

export interface StoredDemoAccount {
  student: StudentProfile;
  /**
   * Non-reversible digest so plaintext passwords are not persisted in local storage.
   * Production auth will move to Supabase Auth once the table schema is configured.
   */
  mockCredentialDigest: string;
}

/**
 * No pre-seeded fake student accounts.
 * Only accounts registered by the user are stored locally until Supabase is connected.
 */
export const INITIAL_DEMO_ACCOUNTS: StoredDemoAccount[] = [];
