import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';
import { createAppClient } from '@/lib/supabase/client';

let client: SupabaseClient | undefined;

export function studentClient() {
  client ??= createAppClient({
    detectSessionInUrl: false,
    persistSession: true,
    autoRefreshToken: Platform.OS === 'web' || AppState.currentState === 'active',
    storage: Platform.OS === 'web' ? AsyncStorage : {
      getItem: SecureStore.getItemAsync,
      setItem: SecureStore.setItemAsync,
      removeItem: SecureStore.deleteItemAsync,
    },
  });
  return client;
}

export function studentAuth() {
  return studentClient().auth;
}
