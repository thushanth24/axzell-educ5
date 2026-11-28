import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { adminCookie, adminCookieOptions, adminFetch, adminSupabaseConfig } from "./admin-config";

export async function createAdminSession(writable = false) {
  const config = adminSupabaseConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: adminCookieOptions,
    global: adminFetch,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(entries) {
        if (writable) for (const { name, value, options } of entries) jar.set(name, value, options);
      },
    },
  });
}

export async function clearAdminCookies() {
  const jar = await cookies();
  for (const { name } of jar.getAll()) {
    if (name === adminCookie || name.startsWith(`${adminCookie}.`)) jar.delete(name);
  }
}

export const getAdminAccess = cache(async () => {
  const supabase = await createAdminSession();
  if (!supabase) return { status: "configuration" } as const;
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (!user) return { status: authError && (!authError.status || authError.status >= 500) ? "unavailable" : "signed-out" } as const;
  const { data, error } = await supabase.rpc("admin_has_access");
  if (error) return { status: "unavailable" } as const;
  if (data !== true) return { status: "forbidden" } as const;
  return { status: "allowed", supabase, user } as const;
});

export async function requireAdmin() {
  const access = await getAdminAccess();
  if (access.status !== "allowed") redirect("/admin/login");
  return access;
}

export function createStudentProvisioner() {
  const config = adminSupabaseConfig();
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!config || !secret) return null;
  return createClient(config.url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: adminFetch,
  });
}
