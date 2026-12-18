import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawSupabaseUrl =
  (typeof import.meta !== 'undefined'
    ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_URL
    : undefined) ?? '';

const rawSupabaseAnonKey =
  (typeof import.meta !== 'undefined'
    ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SUPABASE_ANON_KEY
    : undefined) ?? '';

const supabaseUrl = rawSupabaseUrl.trim();
const supabaseAnonKey = rawSupabaseAnonKey.trim();

export function isSupabaseConfigured(): boolean {
  return (
    /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(supabaseUrl) ||
    (/^https?:\/\//.test(supabaseUrl) && supabaseAnonKey.length > 20)
  ) && supabaseAnonKey.length > 0;
}

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
