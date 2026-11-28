"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/supabase/admin";
import { validateQuestionContent } from "@/lib/question-bank/validation";
import { readGrade, uuid, writeError } from "./data";
import { bankPath, difficulties, reviewPath, taxonomyPath } from "./bank-model";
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
  revalidatePath(reviewPath);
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

export type TransitionResult = {
  error?: string;
  affectedQuizzes?: { quiz_id: string; grade_id: number; quiz_date: string; position: number }[];
};

export async function transitionBankQuestion(_: TransitionResult, form: FormData): Promise<TransitionResult> {
  const { supabase } = await requireAdmin();
  const id = field(form, "id");
  const expected = field(form, "version");
  const timestamp = revision(form);
  const action = field(form, "action");
  const reason = field(form, "reason") || null;
  const factualVerified = form.has("factualVerified");
  const returnTo = field(form, "returnTo");

  if (!validId(id) || !validId(expected) || !timestamp
    || !["submit_for_review", "approve", "reject", "revoke", "archive", "restore"].includes(action)) {
    return { error: "Invalid review request. Reload and try again." };
  }
  if (action === "approve" && !factualVerified) {
    return { error: "Confirm factual and educational accuracy before approving." };
  }
  if ((action === "reject" || action === "revoke") && (!reason || reason.length > 500)) {
    return { error: "Enter a reason (up to 500 characters)." };
  }

  const { data, error } = await supabase.rpc("admin_transition_bank_question", {
    p_id: id,
    p_expected_version: expected,
    p_expected_at: timestamp,
    p_action: action,
    p_reason: reason,
    p_factual_verified: factualVerified,
  });
  if (error) return { error: writeError(error, "This question changed. Reload and try again.") };

  refreshBank();
  const result = data as { affected_future_quizzes?: TransitionResult["affectedQuizzes"] } | null;
  if (returnTo === "queue") {
    return { affectedQuizzes: result?.affected_future_quizzes ?? [] };
  }
  redirect(`${bankPath}/${id}?saved=1`);
}

export type BulkReviewState = {
  error?: string;
  summary?: {
    updated_count: number;
    conflict_count: number;
    error_count: number;
    outcomes: { id: string; outcome: "updated" | "conflict" | "error"; status: string | null; reason: string | null }[];
  };
};

export async function bulkReviewQuestions(_: BulkReviewState, form: FormData): Promise<BulkReviewState> {
  const { supabase } = await requireAdmin();
  const action = field(form, "action");
  const reason = field(form, "reason") || null;
  const factualVerified = form.has("factualVerified");

  if (!["submit_for_review", "approve", "reject", "archive"].includes(action)) {
    return { error: "Choose a valid batch review action." };
  }
  if (action === "approve" && !factualVerified) {
    return { error: "Confirm factual and educational accuracy before bulk approving." };
  }
  if (action === "reject" && (!reason || reason.length > 500)) {
    return { error: "Enter a rejection reason for the batch (up to 500 characters)." };
  }

  const rawItems = form.getAll("selectedItem");
  const items: { id: string; version_id: string; updated_at: string }[] = [];
  for (const raw of rawItems) {
    if (typeof raw !== "string") continue;
    try {
      const parsed = JSON.parse(raw) as { id?: string; version_id?: string; updated_at?: string };
      if (parsed.id && validId(parsed.id) && parsed.version_id && validId(parsed.version_id) && parsed.updated_at) {
        items.push({ id: parsed.id, version_id: parsed.version_id, updated_at: parsed.updated_at });
      }
    } catch {
      // Ignore malformed client tokens.
    }
  }

  if (items.length === 0) {
    return { error: "Select at least one question." };
  }
  if (items.length > 200) {
    return { error: "Select at most 200 questions per batch." };
  }

  const { data, error } = await supabase.rpc("admin_bulk_review_questions", {
    p_items: items,
    p_action: action,
    p_reason: reason,
    p_factual_verified: factualVerified,
  });
  if (error) return { error: writeError(error, "Batch review failed.") };

  refreshBank();
  return { summary: data as BulkReviewState["summary"] };
}
