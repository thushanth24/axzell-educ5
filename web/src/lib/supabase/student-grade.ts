import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies, headers } from "next/headers";
import { adminSupabaseConfig } from "./admin-config";
import { parseGrade } from "@/constants/grades";
import { studentCookieOptions, studentGradeHeader } from "@/constants/student-session";

export async function selectedStudentGrade() {
  return parseGrade((await headers()).get(studentGradeHeader));
}

export async function studentServerClient(writable = true) {
  const config = adminSupabaseConfig();
  if (!config) return null;
  const jar = await cookies();
  return createServerClient(config.url, config.key, {
    cookieOptions: studentCookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(entries) {
        if (writable) for (const { name, value, options } of entries) jar.set(name, value, options);
      },
    },
  });
}
