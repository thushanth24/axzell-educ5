import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import { QuizError } from '@/utils/validation';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

export const hasSupabaseSetting = !!(url || key);

function isPublicKey(value: string) {
  if (value.startsWith('sb_publishable_')) return true;
  const jwt = value.split('.');
  if (jwt.length !== 3) return false;
  try {
    const payload = jwt[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(globalThis.atob(payload)).role === 'anon';
  } catch {
    return false;
  }
}

export function createAppClient(auth: SupabaseClientOptions<'public'>['auth'] = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
}) {
  if (!url || !key || !isPublicKey(key)) throw new QuizError('configuration');
  if (!/^https:\/\//i.test(url) && !(__DEV__ && /^http:\/\//i.test(url))) throw new QuizError('configuration');
  try {
    return createClient(url, key, {
      auth,
      global: {
        fetch: async (input, init) => {
          const timer = new AbortController();
          const handle = setTimeout(() => timer.abort(), 12000);
          try {
            return await fetch(input, { ...init, signal: timer.signal });
          } finally {
            clearTimeout(handle);
          }
        },
      },
    });
  } catch {
    throw new QuizError('configuration');
  }
}
