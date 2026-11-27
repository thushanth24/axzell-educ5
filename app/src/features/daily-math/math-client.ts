import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';
import { createMathApi, isPublicKey, readDraft } from '@math/api';
import { createMathSession } from '@math/session';

let client: SupabaseClient | undefined;
const secureStorage = {
  getItem: SecureStore.getItemAsync,
  setItem: SecureStore.setItemAsync,
  removeItem: SecureStore.deleteItemAsync,
};

const api = createMathApi(() => {
  if (client) return client;
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key || !isPublicKey(key) ||
      !(/^https:\/\//i.test(url) || (__DEV__ && /^http:\/\//i.test(url)))) {
    throw new Error('Public Supabase credentials required');
  }
  const instance = createClient(url, key, {
    auth: {
      detectSessionInUrl: false,
      storage: Platform.OS === 'web' ? AsyncStorage : secureStorage,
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
  if (Platform.OS !== 'web') AppState.addEventListener('change', (status) => {
    if (status === 'active') void instance.auth.startAutoRefresh();
    else void instance.auth.stopAutoRefresh();
  });
  client = instance;
  return instance;
});

export function newMathSession() {
  return createMathSession(api, {
    read: async (key) => readDraft(await AsyncStorage.getItem(key)),
    write: (key, answers) => Object.keys(answers).length
      ? AsyncStorage.setItem(key, JSON.stringify(answers))
      : AsyncStorage.removeItem(key),
  });
}
