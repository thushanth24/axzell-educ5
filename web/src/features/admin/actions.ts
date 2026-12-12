"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearAdminCookies, createAdminSession, requireAdmin } from "@/lib/supabase/admin";
import { readGrade, uuid, writeError } from "./data";
import type { AdminFormState } from "./form";

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function password(form: FormData) {
  const value = form.get("password");
  return typeof value === "string" ? value : "";
}

function dateField(form: FormData) {
  const value = field(form, "date");
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value ? value : null;
}

function version(form: FormData) {
  const value = field(form, "version");
  return /^[0-9a-f]{32}$/.test(value) ? value : null;
}

export async function adminLogin(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const supabase = await createAdminSession(true);
  if (!supabase) return { error: "Configure the Supabase project before signing in." };
  const email = field(form, "email");
  const secret = password(form);
  if (!email || email.length > 254 || !secret || secret.length > 256) return { error: "Enter your administrator email and password." };
  const { error } = await supabase.auth.signInWithPassword({ email, password: secret });
  if (error) return { error: error.status === 429 ? "Too many sign-in attempts. Try again later."
    : !error.status || error.status >= 500 ? "Sign-in is temporarily unavailable." : "Sign-in failed. Check your email and password." };
  const { data, error: accessError } = await supabase.rpc("admin_has_access");
  if (data !== true) {
    await supabase.auth.signOut({ scope: "local" });
    await clearAdminCookies();
    return { error: accessError ? "Admin access could not be checked. Verify the admin migration and try again."
      : "This account does not have administrator access." };
  }
  redirect("/admin");
}

export async function adminLogout() {
  const supabase = await createAdminSession(true);
  await supabase?.auth.signOut({ scope: "local" });
  await clearAdminCookies();
  redirect("/admin/login");
}

export async function setScholarshipGrade(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const id = field(form, "id");
  const grade = readGrade(field(form, "grade"));
  if (!uuid.test(id) || !grade) return { error: "Choose a student and grade." };

  const { error } = await supabase.rpc("admin_set_scholarship_grade", { p_id: id, p_grade: grade });
  if (error) return { error: writeError(error, "The grade could not be saved.") };
  revalidatePath("/admin/students");
  return { success: "Grade saved." };
}

function readQuestions(form: FormData) {
  const questions = [];
  const count = 20;
  for (let position = 1; position <= count; position++) {
    if (form.has(`q${position}-clear`)) continue;
    const value = (key: string) => field(form, `q${position}-${key}`);
    const text = value("text");
    const options = [1, 2, 3, 4].map((choice) => value(`option${choice}`));
    const explanation = value("explanation");
    const correct = Number(value("correct"));
    const image = value("image");
    const alt = value("alt");
    const youtube = value("youtube");
    if (![text, explanation, image, alt, youtube, ...options].some(Boolean) && !correct) continue;

    const question = `Question ${position}`;
    if (!text || text.length > 1600 || !explanation || explanation.length > 2000
      || options.some((option) => !option || option.length > 300) || new Set(options).size !== 4
      || !Number.isInteger(correct) || correct < 1 || correct > 4) {
      return { error: `${question} needs a prompt, four different choices, a correct choice, and an explanation.` };
    }
    if ((image && !/^https:\/\/[^\s]+$/.test(image)) || image.length > 1000 || alt.length > 300 || Boolean(image) !== Boolean(alt)
      || (youtube && !/^[\w-]{11}$/.test(youtube))) return { error: `Check the image, alternative text, or YouTube video ID for ${question.toLowerCase()}.` };
    questions.push({ position, text, options, correct, explanation, image: image || null, alt: alt || null, youtube: youtube || null });
  }
  return { questions };
}

export async function saveQuiz(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const id = field(form, "id");
  const grade = readGrade(field(form, "grade"));
  const date = dateField(form);
  if (!grade || !date || (id && (!uuid.test(id) || !version(form)))) return { error: "Choose a grade and quiz date." };
  const result = readQuestions(form);
  if (result.error || !result.questions) return { error: result.error ?? "Check the quiz questions." };
  const publish = field(form, "intent") === "publish";
  if (publish && result.questions.length !== 20) return { error: "Complete all 20 questions before publishing." };
  const { data, error } = await supabase.rpc("admin_save_quiz", {
    p_id: id || null, p_grade: grade, p_date: date, p_questions: result.questions, p_version: version(form), p_publish: publish,
  });
  if (error) return { error: writeError(error, "A quiz is already published for that grade and date.") };
  revalidatePath("/admin", "layout");
  redirect(`/admin/quizzes/${data}?saved=1`);
}

export async function saveReviewedQuiz(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const id = field(form, "id");
  const grade = readGrade(field(form, "grade"));
  const date = dateField(form);
  const draftVersion = version(form);
  const versions = field(form, "reviewedVersions").split(/[\s,]+/).filter(Boolean);
  const publish = field(form, "intent") === "publish";
  if (!grade || !date || (id && (!uuid.test(id) || !draftVersion))) {
    return { error: "Choose a grade and quiz date." };
  }
  if (!versions.length || versions.length > 20 || versions.some((value) => !uuid.test(value))
    || new Set(versions.map((value) => value.toLowerCase())).size !== versions.length) {
    return { error: "Provide up to 20 distinct approved question version IDs." };
  }
  if (publish && versions.length !== 20) return { error: "Choose 20 approved versions before publishing." };
  const { data, error } = await supabase.rpc("admin_save_reviewed_quiz", {
    p_id: id || null, p_grade: grade, p_date: date, p_versions: versions, p_version: draftVersion, p_publish: publish,
  });
  if (error) return { error: writeError(error, "A quiz is already published for that grade and date, or a question was selected twice.") };
  revalidatePath("/admin", "layout");
  redirect(`/admin/quizzes/${data}?saved=1`);
}

export async function reopenScheduledQuiz(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const id = field(form, "id");
  if (!uuid.test(id) || !form.has("confirm")) return { error: "Confirm reopening the scheduled quiz." };
  const { error } = await supabase.rpc("admin_reopen_scheduled_quiz", { p_id: id });
  if (error) return { error: writeError(error, "The quiz could not be reopened.") };
  revalidatePath("/admin", "layout");
  redirect(`/admin/quizzes/${id}?saved=1`);
}
