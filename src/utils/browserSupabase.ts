import { createClient, type SupabaseClient } from '@supabase/supabase-js';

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
        const res = await fetch('/api/auth/config');
        if (!res.ok) {
          lastAuthConfigState = { configured: false };
          return null;
        }
        const data = (await res.json()) as {
          supabaseUrl?: string;
          supabaseAnonKey?: string;
          configured?: boolean;
        };
        if (
          !data?.configured ||
          !data.supabaseUrl ||
          !data.supabaseAnonKey
        ) {
          lastAuthConfigState = { configured: false };
          return null;
        }
        cachedClient = createClient(data.supabaseUrl, data.supabaseAnonKey, {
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
