import 'server-only';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

let client: SupabaseClient | null = null;

/** Server-only database client (service role). Never import this from a client component. */
export function db(): SupabaseClient {
  if (!client) {
    if (!env.supabaseUrl || !env.supabaseService) throw new Error('Supabase is not configured. Add the keys in Vercel → Settings → Environment Variables.');
    client = createClient(env.supabaseUrl, env.supabaseService, { auth: { persistSession: false, autoRefreshToken: false } });
  }
  return client;
}

/** Throw a readable error when a Supabase call fails. */
export function must<T>(res: { data: T; error: any }, what = 'Database request'): T {
  if (res.error) throw new Error(`${what} failed: ${res.error.message}`);
  return res.data;
}
