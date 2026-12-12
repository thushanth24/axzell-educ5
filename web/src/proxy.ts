import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { gradePath, parseGrade } from "@/constants/grades";
import { studentCookieOptions, studentGradeHeader } from "@/constants/student-session";
import { adminCookie, adminCookieOptions, adminFetch, adminSupabaseConfig } from "@/lib/supabase/admin-config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = adminSupabaseConfig();
  if (!request.nextUrl.pathname.startsWith("/admin")) {
    const protectedPage = /^\/(dashboard|grade-[45]|quiz|math|resources)(\/|$)/.test(request.nextUrl.pathname);
    const protectedApi = /^\/api\/quiz(\/|$)/.test(request.nextUrl.pathname);
    if (!protectedPage && !protectedApi) return response;
    let verified = false;
    let grade = null;
    const path = request.nextUrl.pathname;
    const setup = path === "/dashboard/choose-grade";
    let gradeLookupFailed = false;
    if (config) {
      const supabase = createServerClient(config.url, config.key, {
        cookieOptions: studentCookieOptions,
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
      if (verified && user) {
        const { data, error } = await supabase.from("scholarship_student_grades")
          .select("grade").eq("user_id", user.id).maybeSingle();
        grade = parseGrade(data?.grade);
        gradeLookupFailed = !!error;
      }
    }
    function finish(target: NextResponse) {
      if (target !== response) {
        for (const cookie of response.cookies.getAll()) target.cookies.set(cookie);
      }
      target.headers.set("Cache-Control", "private, no-store");
      return target;
    }
    if (!verified) {
      if (protectedApi) return finish(NextResponse.json({ error: "Sign in required" }, { status: 401 }));
      const login = new URL("/login", request.url);
      login.searchParams.set("next", path + request.nextUrl.search);
      return finish(NextResponse.redirect(login));
    }
    if (gradeLookupFailed) {
      return finish(protectedApi ? NextResponse.json({ error: "Grade is temporarily unavailable" }, { status: 503 })
        : new NextResponse("We couldn’t load your grade. Please try again later.", { status: 503 }));
    }
    if (!grade && !setup) {
      if (protectedApi) return finish(NextResponse.json({ error: "Choose a grade first" }, { status: 403 }));
      return finish(NextResponse.redirect(new URL("/dashboard/choose-grade", request.url)));
    }
    const requestedGrade = parseGrade(path.match(/^\/(?:grade-|quiz\/|api\/quiz\/|dashboard\/groups\/)([45])(?:\/|$)/)?.[1]);
    if (grade && requestedGrade && requestedGrade !== grade) {
      if (protectedApi) return finish(NextResponse.json({ error: "This quiz is for a different grade" }, { status: 403 }));
      return finish(NextResponse.redirect(new URL(path.startsWith("/dashboard/groups/") ? "/dashboard#whatsapp-groups-title" : gradePath(grade), request.url)));
    }
    const forwarded = new Headers(request.headers);
    forwarded.delete(studentGradeHeader);
    if (grade) forwarded.set(studentGradeHeader, String(grade));
    return finish(NextResponse.next({ request: { headers: forwarded } }));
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
