"use client";
import { createBrowserClient } from "@supabase/ssr";

export function studentClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) throw new Error("Sign-in is not configured.");
  return createBrowserClient(url, key, { cookieOptions: { name: "axzell-student-session", sameSite: "lax" } });
}
