import "server-only";

export const adminCookie = "axzell-admin-session";

export function adminSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  try {
    if (!key.startsWith("sb_publishable_") &&
        JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role !== "anon") return null;
    return { url: new URL(url).href, key };
  } catch {
    return null;
  }
}

export const adminCookieOptions = {
  name: adminCookie,
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

export const adminFetch = {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => fetch(input, {
    ...init, cache: "no-store", signal: AbortSignal.timeout(12000),
  }),
};
