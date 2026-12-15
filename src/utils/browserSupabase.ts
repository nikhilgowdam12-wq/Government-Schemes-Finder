import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { parseValidSupabaseUrl, normalizeSupabaseKey } from './supabaseConfig.ts';

let cachedClient: SupabaseClient | null = null;
let configPromise: Promise<SupabaseClient | null> | null = null;
let lastAuthConfigState = { configured: false };

export async function getBrowserSupabaseClient(): Promise<{
  client: SupabaseClient | null;
  configured: boolean;
}> {
  if (cachedClient) {
    return { client: cachedClient, configured: true };
  }

  if (!configPromise) {
    configPromise = (async () => {
      try {
        const envUrl = parseValidSupabaseUrl(
          import.meta.env.VITE_SUPABASE_URL as string | undefined,
        );
        const envAnonKey = normalizeSupabaseKey(
          import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined,
        );

        let supabaseUrl = envUrl;
        let supabaseAnonKey = envAnonKey;

        if (!supabaseUrl || !supabaseAnonKey) {
          const res = await fetch('/api/auth/config');
          if (res.ok) {
            const data = (await res.json()) as {
              supabaseUrl?: string;
              supabaseAnonKey?: string;
              configured?: boolean;
            };
            if (data?.configured && data.supabaseUrl && data.supabaseAnonKey) {
              supabaseUrl = parseValidSupabaseUrl(data.supabaseUrl);
              supabaseAnonKey = normalizeSupabaseKey(data.supabaseAnonKey);
            }
          }
        }

        if (!supabaseUrl || !supabaseAnonKey) {
          lastAuthConfigState = { configured: false };
          return null;
        }

        cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        });
        lastAuthConfigState = { configured: true };
        return cachedClient;
      } catch {
        lastAuthConfigState = { configured: false };
        return null;
      }
    })();
  }

  const client = await configPromise;
  return { client, configured: Boolean(client) || lastAuthConfigState.configured };
}
