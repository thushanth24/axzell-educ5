import "server-only";

import { createClient } from "@supabase/supabase-js";

export function createQuizSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Supabase configuration is incomplete.");
  const legacyToken = key.split(".");
  if (!key.startsWith("sb_publishable_") &&
    (legacyToken.length !== 3 || JSON.parse(Buffer.from(legacyToken[1], "base64url").toString()).role !== "anon")) {
    throw new Error("Quiz requests require a public Supabase key.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: AbortSignal.timeout(12000) }),
    },
  });
}
