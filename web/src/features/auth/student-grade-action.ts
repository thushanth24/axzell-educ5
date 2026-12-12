"use server";

import { redirect } from "next/navigation";
import { parseGrade } from "@/constants/grades";
import { studentServerClient } from "@/lib/supabase/student-grade";

export async function saveStudentGrade(_message: string, form: FormData) {
  const input = form.get("name");
  const name = typeof input === "string" ? input.trim().replace(/\s+/g, " ") : "";
  if (!name || name.length > 80) return "Enter a student name up to 80 characters.";

  const grade = parseGrade(form.get("grade"));
  if (!grade) return "Choose Grade 4 or Grade 5.";

  const supabase = await studentServerClient();
  if (!supabase) return "We couldn’t save your profile. Please try again.";

  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.phone || !user.phone_confirmed_at) redirect("/login");

  const { error: nameError } = await supabase.auth.updateUser({ data: { student_name: name } });
  if (nameError) return "We couldn’t save your name. Please try again.";

  const { error } = await supabase.from("scholarship_student_grades").insert({ user_id: user.id, grade });
  if (error && error.code !== "23505") return "We couldn’t save your profile. Please try again.";

  redirect("/dashboard");
}
