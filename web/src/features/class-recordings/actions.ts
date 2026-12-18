"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseGrade } from "@/constants/grades";
import type { AdminFormState } from "@/features/admin/form";
import { requireAdmin } from "@/lib/supabase/admin";
import { parseRecordingYouTubeUrl } from "../../../../shared/class-recordings";

function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function createScholarshipClass(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const grade = parseGrade(form.get("grade"));
  const name = field(form, "name");
  if (!grade) return { error: "Choose the class grade." };
  if (!name || name.length > 120) return { error: "Enter a class name up to 120 characters." };

  const { data, error } = await supabase.from("scholarship_classes").insert({ grade, name }).select("id").single();
  if (error?.code === "23505") return { error: "A class with this name already exists for that grade." };
  if (error) return { error: "We couldn’t create the class. Please try again." };

  revalidatePath("/admin/class-recordings");
  revalidatePath("/dashboard/recordings");
  redirect(`/admin/class-recordings?class=${data.id}#recording-class`);
}

export async function createClassRecording(_state: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const classId = field(form, "class_id");
  const title = field(form, "title");
  const date = field(form, "recorded_on");
  const videoId = parseRecordingYouTubeUrl(field(form, "youtube_url"));

  if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(classId)) return { error: "Choose a class." };
  if (!title || title.length > 160) return { error: "Enter a title up to 160 characters." };
  const parsedDate = new Date(date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith("0000") ||
      !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return { error: "Choose a valid recording date." };
  }
  if (!videoId) return { error: "Paste a valid YouTube video link." };

  const { error } = await supabase.from("class_recordings")
    .insert({ class_id: classId, title, recorded_on: date, youtube_video_id: videoId });
  if (error?.code === "23503") return { error: "This class is no longer available. Choose another class." };
  if (error?.code === "23505") return { error: "This video was already added to the selected class." };
  if (error) return { error: "We couldn’t save the recording. Please try again." };

  revalidatePath("/admin/class-recordings");
  revalidatePath("/dashboard/recordings");
  return { success: "Recording added to the class." };
}
