import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

import { getConfig } from '~/shared/config/environment';
import { storage } from '~/shared/services/storage';

import type { Database } from './types.gen';

// The session (also the anonymous one) lives in MMKV under `supabase.` keys, so the user stays
// the same across launches and the app knows who it is without the network.
const sessionStorage = {
  getItem: (key: string) => storage.getString(`supabase.${key}`) ?? null,
  setItem: (key: string, value: string) => storage.set(`supabase.${key}`, value),
  removeItem: (key: string) => {
    storage.remove(`supabase.${key}`);
  },
};

let client: SupabaseClient<Database> | null = null;

// The one Supabase client. Null while the build has no project configured
// (docs/10-implementation-plan.md, 0.6).
export const getSupabase = (): SupabaseClient<Database> | null => {
  if (client) return client;
  const config = getConfig().supabase;
  if (!config) return null;

  client = createClient<Database>(config.url, config.publishableKey, {
    auth: {
      storage: sessionStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });

  // Tokens refresh only while the app is in the foreground.
  const supabase = client;
  AppState.addEventListener('change', state => {
    if (state === 'active') void supabase.auth.startAutoRefresh();
    else void supabase.auth.stopAutoRefresh();
  });

  return client;
};
