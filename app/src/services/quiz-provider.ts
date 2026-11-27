import { createQuizClient, hasSupabaseSetting } from '@/lib/supabase/client';
import type { QuizProvider } from '@/types/education';
import { QuizError } from '@/utils/validation';
import { createMockProvider } from './mock-provider';
import { createSupabaseProvider } from './supabase-provider';

const mode = process.env.EXPO_PUBLIC_QUIZ_DATA_MODE?.trim();
export const demoMode = mode === 'mock' || (!mode && __DEV__ && !hasSupabaseSetting);
let provider: QuizProvider | undefined;

export function quizProvider() {
  if (provider) return provider;
  if (demoMode) return (provider = createMockProvider());
  if (mode && mode !== 'supabase') throw new QuizError('configuration');
  const client = createQuizClient();
  return (provider = createSupabaseProvider((name, args) => client.rpc(name, args)));
}
