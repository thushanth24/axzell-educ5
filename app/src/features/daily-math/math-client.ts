import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';
import { createMathApi, isPublicKey, readDraft } from '@math/api';
import { createMathSession } from '@math/session';

const secureStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

const authStorage = Platform.OS === 'web' ? AsyncStorage : secureStorage;

function mathStorageKey(url: string, profileId: number) {
  const project = new URL(url).hostname.replace(/[^a-z0-9.-]/gi, '-');
  return `sb-${project}-math-profile-${profileId}`;
}

export async function clearMathProfileData(profileId: number, userId: string) {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  if (url) await authStorage.removeItem(mathStorageKey(url, profileId));
  const draftPrefix = `axzell-math:${userId}:`;
  const keys = (await AsyncStorage.getAllKeys()).filter((key) => key.startsWith(draftPrefix));
  if (keys.length) await AsyncStorage.multiRemove(keys);
}

export function newMathSession(profileId: number) {
  let client: SupabaseClient | undefined;
  const api = createMathApi(() => {
    if (client) return client;
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
    const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
    if (!url || !key || !isPublicKey(key) ||
        !(/^https:\/\//i.test(url) || (__DEV__ && /^http:\/\//i.test(url)))) {
      throw new Error('Public Supabase credentials required');
    }
    client = createClient(url, key, {
      auth: {
        detectSessionInUrl: false,
        storage: authStorage,
        storageKey: mathStorageKey(url, profileId),
        autoRefreshToken: Platform.OS === 'web' || AppState.currentState === 'active',
      },
      global: {
        fetch: async (input, init) => {
          const timeout = new AbortController();
          const timer = setTimeout(() => timeout.abort(), 15000);
          try {
            return await fetch(input, { ...init, signal: timeout.signal });
          } finally {
            clearTimeout(timer);
          }
        },
      },
    });
    return client;
  });

  const session = createMathSession(api, {
    read: async (key) => readDraft(await AsyncStorage.getItem(key)),
    write: (key, answers) => Object.keys(answers).length
      ? AsyncStorage.setItem(key, JSON.stringify(answers))
      : AsyncStorage.removeItem(key),
  });

  return {
    ...session,
    setAuthRefresh(active: boolean) {
      if (active) void client?.auth.startAutoRefresh();
      else void client?.auth.stopAutoRefresh();
    },
  };
}
