import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { adminCookie, adminCookieOptions, adminFetch, adminSupabaseConfig } from "@/lib/supabase/admin-config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = adminSupabaseConfig();
  if (!request.nextUrl.pathname.startsWith("/admin")) {
    const protectedPage = /^\/(dashboard|grade-[45]|quiz|math|resources)(\/|$)/.test(request.nextUrl.pathname);
    const protectedApi = /^\/api\/quiz(\/|$)/.test(request.nextUrl.pathname);
    if (!protectedPage && !protectedApi) return response;
    let verified = false;
    if (config) {
      const supabase = createServerClient(config.url, config.key, {
        cookieOptions: { name: "axzell-student-session", sameSite: "lax" },
        cookies: {
          getAll: () => request.cookies.getAll(),
          setAll(entries) {
            for (const { name, value } of entries) request.cookies.set(name, value);
            response = NextResponse.next({ request });
            for (const { name, value, options } of entries) response.cookies.set(name, value, options);
          },
        },
      });
      const { data: { user } } = await supabase.auth.getUser();
      verified = !!user?.phone && !!user.phone_confirmed_at;
    }
    if (!verified) {
      if (protectedApi) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
      const login = new URL("/login", request.url);
      login.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
      return NextResponse.redirect(login);
    }
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  if (config && request.cookies.getAll().some(({ name }) => name === adminCookie || name.startsWith(`${adminCookie}.`))) {
    const supabase = createServerClient(config.url, config.key, {
      cookieOptions: adminCookieOptions,
      global: adminFetch,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(entries, headers) {
          for (const { name, value } of entries) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of entries) response.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers ?? {})) response.headers.set(name, value);
        },
      },
    });
    await supabase.auth.getClaims();
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = { matcher: ["/dashboard/:path*", "/admin/:path*", "/grade-4/:path*", "/grade-5/:path*", "/quiz/:path*", "/math/:path*", "/resources/:path*", "/api/quiz/:path*"] };
