"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin";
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

  const text = field(form, "text");
  const explanation = field(form, "explanation");
  const options = [1, 2, 3, 4].map((n) => field(form, `option${n}`).normalize("NFC"));
  const correct = Number(field(form, "correct"));
  if (!text || text.length > 1600 || !explanation || explanation.length > 2000
    || options.some((option) => !option || option.length > 300) || new Set(options).size !== 4
    || ![1, 2, 3, 4].includes(correct)) {
    return { error: "Enter a question, four different choices, the correct choice and an explanation." };
  }
  const image = field(form, "image");
  const alt = field(form, "alt");
  const youtube = field(form, "youtube");
  const url = URL.canParse(image) ? new URL(image) : null;
  if ((image && (url?.protocol !== "https:" || url.username || url.password || /\s|\\/.test(image)))
    || image.length > 1000 || alt.length > 300 || Boolean(image) !== Boolean(alt)
    || (youtube && !/^[\w-]{11}$/.test(youtube))) {
    return { error: "Check the HTTPS image URL, alternative text or YouTube video ID." };
  }
  const { data, error } = await supabase.rpc("admin_save_bank_question", {
    p_id: id || null, p_expected_version: expected || null, p_expected_at: timestamp, p_grade: grade,
    p_category: category, p_topic: topic, p_difficulty: difficulty, p_text: text, p_options: options,
    p_correct: correct, p_explanation: explanation, p_image: image || null, p_alt: alt || null, p_youtube: youtube || null,
    p_source_reference: field(form, "sourceReference") || null, p_source_permission: field(form, "sourcePermission") || null,
  });
  if (error) return { error: writeError(error, "A conflicting change was saved. Reload and try again.") };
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
