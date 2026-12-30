import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { isSupabaseServerConfigured, serverEnv } from './env.js';

let adminClient: SupabaseClient | null = null;

/**
 * Creates or returns a Supabase client configured for backend token verification.
 * Uses the service-role key if present (for admin/server checks) or falls back
 * to the anon key when verifying user JWTs via `auth.getUser(token)`.
 */
export function getSupabaseAuthClient(): SupabaseClient {
  if (!isSupabaseServerConfigured()) {
    throw new Error(
      'Supabase environment variables (SUPABASE_URL and SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY) are not configured.'
    );
  }

  if (!adminClient) {
    const key = serverEnv.supabaseServiceRoleKey || serverEnv.supabaseAnonKey;
    adminClient = createClient(serverEnv.supabaseUrl, key, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }

  return adminClient;
}

/**
 * Creates a request-scoped Supabase client acting under the authenticated user's
 * JWT so PostgreSQL Row Level Security (RLS) policies apply natively per request.
 */
export function createSupabaseUserClient(accessToken: string): SupabaseClient {
  if (!serverEnv.supabaseUrl || !serverEnv.supabaseAnonKey) {
    throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY are required to create a user-scoped client.');
  }

  return createClient(serverEnv.supabaseUrl, serverEnv.supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
