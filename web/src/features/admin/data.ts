import "server-only";

import type { PostgrestError } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin";

export type Grade = 4 | 5;
export type Student = { id: string; name: string | null; email: string | null; grade: Grade };
export type StudentRecord = Student & { attempts: {
  date: string; set: string; grade: Grade; marks: number | null; correct: number | null; submittedAt: string | null;
}[] };
export type Quiz = { id: string; grade: Grade; date: string; publishedAt: string | null; count: number; needsReplacement?: boolean };
export type MathSet = { id: string; grade: Grade; day: number; date: string | null; count: number };
export type Question = { position: number; text: string; options: (string | null)[]; correct: number | null; explanation: string | null };
export type QuizQuestion = Question & { image: string | null; alt: string | null; youtube: string | null };
export type MathQuestion = Question & { topic: string; pages: number[] };
export type QuizEditorData = Omit<Quiz, "count"> & {
  version: string; questions: QuizQuestion[]; reviewedVersionIds?: string[];
};
export type MathEditorData = Omit<MathSet, "count"> & { version: string | null; questions: MathQuestion[] };
export type Overview = { students: number; submissions: number; quizDrafts: number; scheduledMath: number;
  grades: { grade: Grade; students: number; submissions: number; average: number | null }[] };

export const pageSize = 25;
export const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
export const setId = /^G([45])-D([1-5])$/;

export function readGrade(value: unknown): Grade | null {
  return value === "4" ? 4 : value === "5" ? 5 : null;
}

export function readPage(value: unknown) {
  return typeof value === "string" && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export async function adminRead<T>(name: string, args: Record<string, unknown> = {}) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.rpc(name, args);
  if (error) {
    console.error("Admin database request failed", name, error.code);
    throw new Error("Unable to load the admin workspace.");
  }
  return data as T;
}

export async function studentRecord(id: string) {
  if (!uuid.test(id)) notFound();
  const student = await adminRead<StudentRecord | null>("admin_student", { p_id: id });
  if (!student) notFound();
  return student;
}

export function writeError(error: PostgrestError, duplicate: string) {
  if (error.code === "23505") return duplicate;
  if (error.code === "22023" || error.code === "P0002" || error.code === "40001" || error.code === "P0001") return error.message;
  if (error.code === "42501") return "Administrator access is required.";
  console.error("Admin database write failed", error.code);
  return "The changes could not be saved. Try again.";
}
