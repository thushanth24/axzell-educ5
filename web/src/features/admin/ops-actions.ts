"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/admin";
import { alertsPath, builderPath, calendarPath, publishedPath, settingsPath } from "./bank-model";

export type OpsActionState = {
  error?: string;
  message?: string;
  data?: Record<string, unknown>;
};

export async function saveQuizSettingsAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const grade = Number(form.get("grade")) === 5 ? 5 : 4;
  const questionCount = Number(form.get("questionCount"));
  const categoryAllocations = {
    mathematics: Number(form.get("alloc_mathematics") ?? 0),
    "logical-reasoning": Number(form.get("alloc_logical_reasoning") ?? 0),
    environment: Number(form.get("alloc_environment") ?? 0),
    "tamil-language": Number(form.get("alloc_tamil_language") ?? 0),
    "general-knowledge": Number(form.get("alloc_general_knowledge") ?? 0),
  };
  const difficultyAllocations = {
    easy: Number(form.get("diff_easy") ?? 0),
    medium: Number(form.get("diff_medium") ?? 0),
    hard: Number(form.get("diff_hard") ?? 0),
  };
  const topicMinimums = Object.fromEntries(Array.from(form.entries())
    .filter(([key, value]) => key.startsWith("topic_") && value !== "" && value !== "0")
    .map(([key, value]) => [key.slice("topic_".length), Number(value)]));

  const { error } = await supabase.rpc("admin_save_quiz_settings", {
    p_grade: grade,
    p_question_count: questionCount,
    p_category_allocations: categoryAllocations,
    p_difficulty_allocations: difficultyAllocations,
    p_topic_cap: Number(form.get("topicCap") ?? 4),
    p_template_cap: Number(form.get("templateCap") ?? 3),
    p_template_cooldown_days: Number(form.get("cooldownDays") ?? 7),
    p_allow_reuse: form.has("allowReuse"),
    p_advance_window_days: Number(form.get("advanceWindowDays") ?? 30),
    p_publication_time: String(form.get("publicationTime") ?? "00:00:00"),
    p_automation_enabled: form.has("automationEnabled"),
    p_fallback_policy: String(form.get("fallbackPolicy") ?? "allow_same_grade_approved"),
    p_low_stock: Number(form.get("lowStock") ?? 1000),
    p_replenishment: Number(form.get("replenishment") ?? 750),
    p_critical: Number(form.get("critical") ?? 250),
    p_topic_minimums: topicMinimums,
    p_timezone: String(form.get("timezone") ?? "Asia/Colombo").trim(),
  });
  if (error) return { error: error.message };
  revalidatePath(settingsPath);
  return { message: `Grade ${grade} quiz settings saved.` };
}

export async function autoBuildQuizAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const grade = Number(form.get("grade")) === 5 ? 5 : 4;
  const quizDate = String(form.get("quizDate") ?? "").trim();
  const allowFallback = form.has("allowFallback");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(quizDate)) return { error: "Choose a valid YYYY-MM-DD quiz date." };

  const { data, error } = await supabase.rpc("admin_auto_build_quiz", {
    p_grade: grade,
    p_quiz_date: quizDate,
    p_allow_fallback: allowFallback,
  });
  if (error) return { error: error.message };
  const result = data as { ok: boolean; quiz_id?: string; selected_count: number; used_fallback?: boolean; shortages?: { category?: string; topic?: string; difficulty?: string; shortfall: number }[] };
  revalidatePath(builderPath);
  revalidatePath(calendarPath);
  if (!result.ok) {
    return {
      error: `Found ${result.selected_count} eligible questions. Still needed: ${result.shortages?.map((row) => `${row.shortfall} ${row.category ?? row.topic ?? row.difficulty}`).join(", ") || "check the configured quotas and caps"}.`,
    };
  }
  return { message: `Quiz prepared for Grade ${grade} on ${quizDate} (${result.selected_count} questions).${result.used_fallback ? " Used the same-grade category fallback." : ""}`, data: result };
}

export async function saveManagedQuizAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const grade = Number(form.get("grade")) === 5 ? 5 : 4;
  const quizDate = String(form.get("quizDate") ?? "").trim();
  const action = String(form.get("action") ?? "save_draft");
  const quizId = String(form.get("quizId") ?? "").trim() || null;
  const rawBankIds = String(form.get("bankIds") ?? "")
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const { data, error } = await supabase.rpc("admin_save_managed_quiz", {
    p_quiz_id: quizId,
    p_grade: grade,
    p_quiz_date: quizDate,
    p_bank_ids: rawBankIds,
    p_action: action,
  });
  if (error) return { error: error.message };
  revalidatePath(builderPath);
  revalidatePath(calendarPath);
  revalidatePath(publishedPath);
  return { message: `Quiz saved (${action}).`, data: data as Record<string, unknown> };
}

export async function cancelQuizAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const quizId = String(form.get("quizId") ?? "").trim();
  const reason = String(form.get("reason") ?? "").trim();
  const { error } = await supabase.rpc("admin_cancel_quiz", { p_quiz_id: quizId, p_reason: reason });
  if (error) return { error: error.message };
  revalidatePath(calendarPath);
  revalidatePath(builderPath);
  return { message: "Quiz cancelled and reserved questions released." };
}

export async function correctPublishedQuizAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const quizId = String(form.get("quizId") ?? "").trim();
  const position = Number(form.get("position"));
  const newBankId = String(form.get("newBankId") ?? "").trim();
  const reason = String(form.get("reason") ?? "").trim();

  const { error } = await supabase.rpc("admin_correct_published_quiz", {
    p_quiz_id: quizId,
    p_position: position,
    p_new_bank_id: newBankId,
    p_reason: reason,
  });
  if (error) return { error: error.message };
  revalidatePath(publishedPath);
  return { message: `Audited correction applied at position ${position}.` };
}

export async function runAutomationAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const days = Number(form.get("days") ?? 30);
  const { data, error } = await supabase.rpc("admin_run_quiz_automation", { p_days: days });
  if (error) return { error: error.message };
  revalidatePath(calendarPath);
  revalidatePath(alertsPath);
  const res = data as { prepared_count?: number; failed_count?: number; status?: string };
  if (res.status === "skipped_locked") return { message: "Automation run skipped (another run is active)." };
  return { message: `Automation finished: ${res.prepared_count ?? 0} prepared, ${res.failed_count ?? 0} failed.` };
}

export async function evaluateAlertsAction(): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_evaluate_availability_alerts");
  if (error) return { error: error.message };
  revalidatePath(alertsPath);
  return { message: "Availability alerts evaluated." };
}

export async function resolveAlertAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const id = String(form.get("alertId") ?? "").trim();
  const { error } = await supabase.rpc("admin_resolve_alert", { p_id: id });
  if (error) return { error: error.message };
  revalidatePath(alertsPath);
  return { message: "Alert resolved." };
}

export async function resolveQuestionReportAction(_: OpsActionState, form: FormData): Promise<OpsActionState> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.rpc("admin_resolve_question_report", {
    p_report_id: String(form.get("reportId") ?? ""),
  });
  if (error) return { error: error.message };
  revalidatePath("/admin/question-analytics");
  return { message: "Report resolved." };
}
