import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { clientEnv, isSupabaseConfigured } from './env';

let supabaseClient: SupabaseClient | null = null;

/**
 * Returns the singleton Supabase browser client when configured.
 * Uses only the public anon/publishable key; never expose service-role keys in frontend code.
 */
export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }

  if (!supabaseClient) {
    supabaseClient = createClient(clientEnv.supabaseUrl, clientEnv.supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    });
  }

  return supabaseClient;
}
