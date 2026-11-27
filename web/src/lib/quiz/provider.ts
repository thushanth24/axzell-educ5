import "server-only";

import { createMockProvider } from "./mock-provider";
import { createSupabaseProvider } from "./supabase-provider";

export function getQuizProvider() {
  const mode = process.env.QUIZ_DATA_MODE;
  if (mode === "mock") return createMockProvider();
  if (mode === "supabase" || (!mode && (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY))) {
    return createSupabaseProvider();
  }
  if (!mode && process.env.NODE_ENV === "development") return createMockProvider();
  throw new Error("Quiz data provider is not configured.");
}
