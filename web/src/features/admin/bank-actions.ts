"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin";
import { validateQuestionContent } from "@/lib/question-bank/validation";
import { readGrade, uuid, writeError } from "./data";
import { bankPath, difficulties, taxonomyPath } from "./bank-model";
import type { AdminFormState } from "./form";

function field(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function validId(value: string) {
  return uuid.test(value);
}

function revision(form: FormData) {
  const value = field(form, "expected");
  return Number.isFinite(Date.parse(value)) ? value : null;
}

function refreshBank() {
  revalidatePath(bankPath);
  revalidatePath(`${bankPath}/[id]`, "page");
}

export async function saveBankQuestion(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const id = field(form, "id");
  const expected = field(form, "version");
  const timestamp = revision(form);
  const grade = readGrade(field(form, "grade"));
  const category = field(form, "category");
  const topic = field(form, "topic");
  const difficulty = field(form, "difficulty");
  if ((id && (!validId(id) || !validId(expected) || !timestamp)) || !grade
    || !validId(category) || !validId(topic) || !Object.hasOwn(difficulties, difficulty)) {
    return { error: "Choose a grade, category, topic and difficulty." };
  }

  const validated = validateQuestionContent({
    grade,
    language: "ta",
    difficulty,
    text: field(form, "text"),
    options: [1, 2, 3, 4].map((n) => field(form, `option${n}`)),
    correctOneBased: Number(field(form, "correct")),
    explanation: field(form, "explanation"),
    imageUrl: field(form, "image") || null,
    imageAlt: field(form, "alt") || null,
    youtubeId: field(form, "youtube") || null,
    sourceReference: field(form, "sourceReference") || null,
    sourcePermission: field(form, "sourcePermission") || null,
  });
  if (!validated.ok) return { error: validated.errors[0] };
  const v = validated.value;
  const { data, error } = await supabase.rpc("admin_save_bank_question", {
    p_id: id || null, p_expected_version: expected || null, p_expected_at: timestamp, p_grade: v.grade,
    p_category: category, p_topic: topic, p_difficulty: v.difficulty, p_text: v.text, p_options: v.options,
    p_correct: v.correct, p_explanation: v.explanation, p_image: v.imageUrl, p_alt: v.imageAlt, p_youtube: v.youtubeId,
    p_source_reference: v.sourceReference, p_source_permission: v.sourcePermission,
  });
  if (error) return { error: writeError(error, "An identical question already exists in this grade, or a conflicting change was saved.") };
  refreshBank();
  redirect(`${bankPath}/${data}?saved=1`);
}

export async function archiveBankQuestion(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const id = field(form, "id");
  const expected = field(form, "version");
  const timestamp = revision(form);
  const intent = field(form, "intent");
  if (!validId(id) || !validId(expected) || !timestamp || !["archive", "restore"].includes(intent) || !form.has("confirm")) {
    return { error: "Confirm the change before continuing." };
  }
  const { error } = await supabase.rpc("admin_archive_bank_question", {
    p_id: id, p_expected_version: expected, p_expected_at: timestamp, p_archive: intent === "archive",
  });
  if (error) return { error: writeError(error, "The question could not be updated.") };
  refreshBank();
  redirect(`${bankPath}/${id}?saved=1`);
}

export async function saveBankTaxonomy(_: AdminFormState, form: FormData): Promise<AdminFormState> {
  const { supabase } = await requireAdmin();
  const kind = field(form, "kind");
  const id = field(form, "id");
  const expected = revision(form);
  const slug = field(form, "slug");
  const name = field(form, "name");
  if (!["category", "topic"].includes(kind) || !name || name.length > 120
    || (id ? !validId(id) || !expected : slug.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug))) {
    return { error: "Enter a Tamil name and a valid slug for new entries." };
  }
  const values = { p_id: id || null, p_slug: slug || null, p_name: name, p_active: form.has("active"), p_expected: expected };
  const category = field(form, "category");
  const parent = field(form, "parent");
  const grades = ([4, 5] as const).filter((grade) => form.has(`grade-${grade}`));
  if (kind === "topic" && ((!id && !validId(category)) || (parent && !validId(parent)) || !grades.length)) {
    return { error: "Choose a category and at least one grade for the topic." };
  }
  const result = kind === "category"
    ? await supabase.rpc("admin_save_bank_category", values)
    : await supabase.rpc("admin_save_bank_topic", {
      ...values, p_category: category || null, p_parent: parent || null, p_grades: grades,
    });
  if (result.error) return { error: writeError(result.error, "That slug is already in use.") };
  refreshBank();
  revalidatePath(taxonomyPath);
  const selectedCategory = kind === "category" ? result.data : category;
  redirect(`${taxonomyPath}?saved=1${selectedCategory ? `&category=${selectedCategory}` : ""}`);
}
