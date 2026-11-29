"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/admin";
import { getTemplateById, TEMPLATE_REGISTRY } from "@/lib/question-bank/templates/registry";
import {
  generateFromTemplate,
  renderSeededVariation,
  validTemplateConfig,
  SUPPORTED_GENERATION_COUNTS,
  type GeneratedVariation,
  type TemplateSafeConfig,
} from "@/lib/question-bank/templates/engine";
import { resolveTaxonomyBySlugs, type Difficulty, type TaxonomyCatalog } from "@/lib/question-bank/validation";
import { bankPath, generatorPath, reviewPath, templatesPath, type TemplateRecord } from "./bank-model";

export type GeneratorPreviewItem = GeneratedVariation & {
  exactMatchBankId: string | null;
  nearMatches: { bank_id: string; text: string; similarity: number }[];
};

export type GeneratorPreviewState = {
  error?: string;
  batchToken?: string;
  templateId?: string;
  templateVersion?: number;
  grade?: 4 | 5;
  difficulty?: Difficulty;
  baseSeed?: string;
  requestedCount?: number;
  shortfallReason?: string | null;
  items?: GeneratorPreviewItem[];
};

export type SaveGeneratedState = {
  error?: string;
  batch?: {
    id: string;
    status: string;
    saved_count: number;
    duplicate_count: number;
    error_count: number;
    auto_approved: boolean;
  };
};

export type TemplateActionState = {
  error?: string;
  message?: string;
  samples?: GeneratedVariation[];
  multiseedReport?: {
    seedsTested: number;
    totalGenerated: number;
    deterministicMatch: boolean;
    allValid: boolean;
  };
};

export async function syncAndListTemplates(): Promise<{
  settings: { auto_approve_generated: boolean; max_batch_size: number };
  templates: TemplateRecord[];
}> {
  const { supabase } = await requireAdmin();
  const payload = TEMPLATE_REGISTRY.map((t) => ({
    id: t.id,
    version: t.version,
    name: t.name,
    categorySlug: t.categorySlug,
    topicSlug: t.topicSlug,
    subtopicSlug: t.subtopicSlug ?? null,
    grades: [...t.grades],
    difficulties: [...t.difficulties],
    defaultConfig: t.defaultConfig,
  }));

  const sync = await supabase.rpc("admin_sync_templates", { p_templates: payload });
  if (sync.error) throw new Error("Unable to synchronize template metadata.");
  const { data, error } = await supabase.rpc("admin_list_templates");
  if (error || !data) {
    throw new Error("Unable to load template registry.");
  }
  return data as {
    settings: { auto_approve_generated: boolean; max_batch_size: number };
    templates: TemplateRecord[];
  };
}

async function checkBankDuplicates(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"], variations: GeneratedVariation[]) {
  type Match = { row_index: number; exact_match_bank_id: string | null; template_match_bank_id: string | null; near_matches: GeneratorPreviewItem["nearMatches"] };
  const matches = new Map<number, Match>();
  for (let offset = 0; offset < variations.length; offset += 100) {
    const { data, error } = await supabase.rpc("admin_check_import_duplicates", {
      p_rows: variations.slice(offset, offset + 100).map((item) => ({
        row_index: item.slotIndex, grade: item.grade, text: item.text, normalized_hash: item.normalizedHash,
        template_id: item.templateId, template_version: item.templateVersion, parameters: item.parameters,
      })),
      p_threshold: 0.45,
    });
    if (error || !Array.isArray(data)) return null;
    for (const row of data as Match[]) matches.set(row.row_index, row);
  }
  return variations.map((item) => {
    const match = matches.get(item.slotIndex);
    return {
      ...item, exactMatchBankId: match?.exact_match_bank_id ?? match?.template_match_bank_id ?? null,
      nearMatches: match?.near_matches ?? [],
    };
  });
}

function validDifficulty(value: string): value is Difficulty {
  return value === "easy" || value === "medium" || value === "hard";
}

export async function generatePreviewAction(previous: GeneratorPreviewState, form: FormData): Promise<GeneratorPreviewState> {
  const { supabase } = await requireAdmin();
  const { settings, templates } = await syncAndListTemplates();
  const replacementSlot = form.get("replaceSlot");
  if (typeof replacementSlot === "string") {
    const slot = Number(replacementSlot);
    const old = previous.items?.find((item) => item.slotIndex === slot);
    if (!old || !previous.items || previous.items.length > 500) return { ...previous, error: "Generate a preview first." };
    const spec = getTemplateById(old.templateId);
    const metadata = templates.find((row) => row.template_id === old.templateId && row.version === old.templateVersion);
    if (!spec || spec.version !== old.templateVersion || !metadata?.enabled) return { ...previous, error: "Template unavailable for regeneration." };
    const existing = new Set(previous.items.map((item) => item.normalizedHash));
    const candidates = generateFromTemplate(spec, {
      grade: old.grade, difficulty: old.difficulty, count: 12, baseSeed: randomUUID(), config: metadata.config as TemplateSafeConfig,
      existingFingerprints: new Set(previous.items.map((item) => item.templateFingerprint)),
    }).variations.filter((item) => !existing.has(item.normalizedHash));
    const checked = await checkBankDuplicates(supabase, candidates);
    const replacement = checked?.find((item) => !item.exactMatchBankId);
    if (!replacement) return { ...previous, error: "No unique replacement was found. The existing preview is still available." };
    return {
      ...previous, error: undefined, batchToken: randomUUID(),
      items: previous.items.map((item) => item.slotIndex === slot ? { ...replacement, slotIndex: slot } : item),
    };
  }

  const templateId = String(form.get("templateId") ?? "");
  const category = String(form.get("category") ?? "");
  const topic = String(form.get("topic") ?? "");
  const grade = Number(form.get("grade"));
  const difficulty = String(form.get("difficulty") ?? "");
  const requestedCount = Number(form.get("count"));
  const baseSeed = String(form.get("seed") ?? "").trim() || randomUUID();
  if ((grade !== 4 && grade !== 5) || !validDifficulty(difficulty) || baseSeed.length > 120) {
    return { error: "Choose a grade, difficulty, and a seed of up to 120 characters." };
  }
  if (!SUPPORTED_GENERATION_COUNTS.some((count) => count === requestedCount) || requestedCount > settings.max_batch_size) {
    return { error: `Choose a supported count within the ${settings.max_batch_size}-question limit.` };
  }

  const candidates = TEMPLATE_REGISTRY.flatMap((spec) => {
    if ((templateId && templateId !== spec.id) || (category && category !== spec.categorySlug)
      || (topic && topic !== spec.topicSlug) || !spec.grades.includes(grade) || !spec.difficulties.includes(difficulty)) return [];
    const metadata = templates.find((row) => row.template_id === spec.id && row.version === spec.version);
    return metadata?.enabled ? [{ spec, config: metadata.config as TemplateSafeConfig }] : [];
  });
  if (!candidates.length) return { error: "No enabled template matches this grade, difficulty and topic." };

  const seen = new Set<string>();
  const variations: GeneratedVariation[] = [];
  const add = (variation: GeneratedVariation) => {
    if (variations.length < requestedCount && !seen.has(variation.normalizedHash)) {
      seen.add(variation.normalizedHash);
      variations.push({ ...variation, slotIndex: variations.length });
    }
  };
  const balancedCount = Math.ceil(requestedCount / candidates.length);
  const firstPass = candidates.map(({ spec, config }) => generateFromTemplate(spec, {
    grade, difficulty, count: balancedCount, baseSeed, config,
  }).variations);
  for (let index = 0; index < balancedCount; index++) {
    for (const rows of firstPass) if (rows[index]) add(rows[index]);
  }
  for (const { spec, config } of candidates) {
    const deficit = requestedCount - variations.length;
    if (!deficit) break;
    for (const variation of generateFromTemplate(spec, {
      grade, difficulty, count: Math.min(500, deficit + balancedCount), baseSeed, config,
      existingFingerprints: new Set(variations.map((item) => item.templateFingerprint)),
    }).variations) add(variation);
  }
  if (!variations.length) return { error: "No valid unique variations were generated within the retry limit." };
  const items = await checkBankDuplicates(supabase, variations);
  if (!items) return { error: "The duplicate check is unavailable. Try again." };
  const available = items.filter((item) => !item.exactMatchBankId).length;
  return {
    batchToken: randomUUID(), templateId: templateId || undefined,
    templateVersion: templateId ? candidates[0].spec.version : undefined, grade, difficulty, baseSeed, requestedCount, items,
    shortfallReason: available < requestedCount ? `${available} of ${requestedCount} variations are available to save after validation and duplicate checks.` : null,
  };
}

export async function saveGeneratedBatchAction(_: SaveGeneratedState, form: FormData): Promise<SaveGeneratedState> {
  const { supabase } = await requireAdmin();
  const batchToken = String(form.get("batchToken") ?? "").trim();
  const templateId = String(form.get("templateId") ?? "").trim();
  const grade = Number(form.get("grade"));
  const difficulty = String(form.get("difficulty") ?? "");
  const baseSeed = String(form.get("baseSeed") ?? "").trim();
  const requestedCount = Number(form.get("requestedCount"));
  const rawItems = form.getAll("variationPayload");
  if (!batchToken || batchToken.length > 128 || (grade !== 4 && grade !== 5) || !validDifficulty(difficulty)
    || !baseSeed || baseSeed.length > 120 || !SUPPORTED_GENERATION_COUNTS.some((count) => count === requestedCount)
    || !rawItems.length || rawItems.length > requestedCount) return { error: "Generate a valid preview and select questions to save." };

  const [{ templates, settings }, taxonomyResult] = await Promise.all([syncAndListTemplates(), supabase.rpc("admin_bank_taxonomy")]);
  if (taxonomyResult.error || !taxonomyResult.data) return { error: "Unable to load taxonomy before saving." };
  if (requestedCount > settings.max_batch_size) return { error: "The request exceeds the current batch limit." };

  const rows = [];
  for (const raw of rawItems) {
    let uploaded: { templateId?: unknown; templateVersion?: unknown; seed?: unknown; normalizedHash?: unknown };
    try { uploaded = JSON.parse(String(raw)); } catch { return { error: "Invalid preview row." }; }
    if (!uploaded || typeof uploaded.templateId !== "string" || typeof uploaded.seed !== "string" || uploaded.seed.length > 200
      || (templateId && uploaded.templateId !== templateId)) return { error: "Invalid preview row." };
    const spec = getTemplateById(uploaded.templateId);
    const metadata = templates.find((row) => row.template_id === uploaded.templateId && row.version === uploaded.templateVersion);
    if (!spec || spec.version !== uploaded.templateVersion || !metadata?.enabled) return { error: "A selected template is disabled or changed. Generate a new preview." };
    const variation = renderSeededVariation(spec, grade, difficulty, uploaded.seed, metadata.config as TemplateSafeConfig);
    if (!variation || variation.normalizedHash !== uploaded.normalizedHash) return { error: "A selected variation changed. Generate a new preview before saving." };
    const resolved = resolveTaxonomyBySlugs(taxonomyResult.data as TaxonomyCatalog, grade, spec.categorySlug, spec.topicSlug, spec.subtopicSlug ?? null);
    if (!resolved.ok) return { error: resolved.error };
    rows.push({
      template_id: spec.id, template_version: spec.version, category_id: resolved.categoryId, topic_id: resolved.topicId,
      text: variation.text, options: variation.options, correct: variation.correct, explanation: variation.explanation,
      seed: variation.seed, parameters: variation.parameters,
    });
  }

  const { data, error } = await supabase.rpc("admin_save_generated_batch", {
    p_idempotency_key: batchToken, p_template_id: templateId || null,
    p_template_version: templateId ? rows[0].template_version : null, p_grade: grade, p_difficulty: difficulty,
    p_base_seed: baseSeed, p_requested_count: requestedCount, p_auto_approve: false, p_rows: rows,
  });
  if (error || !data) return { error: error?.message ?? "Failed to save generated questions." };
  revalidatePath(bankPath);
  revalidatePath(reviewPath);
  revalidatePath(generatorPath);
  revalidatePath(templatesPath);
  return { batch: data as SaveGeneratedState["batch"] };
}

export async function replenishCategoryAction(
  _: { message?: string; error?: string },
  form: FormData,
): Promise<{ message?: string; error?: string }> {
  const { supabase } = await requireAdmin();
  const grade = Number(form.get("grade"));
  const category = String(form.get("category") ?? "");
  const difficulty = String(form.get("difficulty") ?? "medium");
  if ((grade !== 4 && grade !== 5) || !validDifficulty(difficulty)) return { error: "Choose a grade and difficulty." };

  const [registry, taxonomy] = await Promise.all([
    supabase.rpc("admin_list_templates"),
    supabase.rpc("admin_bank_taxonomy"),
  ]);
  if (registry.error || taxonomy.error || !registry.data || !taxonomy.data) return { error: "Could not load the template catalog." };
  const { templates, settings } = registry.data as {
    templates: TemplateRecord[];
    settings: { max_batch_size: number };
  };
  const candidates = templates.filter((row) => row.enabled && row.approval_status === "approved"
    && row.category_slug === category && row.grades.includes(grade) && row.difficulties.includes(difficulty));
  const limit = Math.min(20, settings.max_batch_size);
  const baseSeed = randomUUID();
  const groups = candidates.flatMap((row) => {
    const spec = getTemplateById(row.template_id);
    if (!spec || spec.version !== row.version) return [];
    const ids = resolveTaxonomyBySlugs(taxonomy.data as TaxonomyCatalog, grade, spec.categorySlug, spec.topicSlug, spec.subtopicSlug ?? null);
    if (!ids.ok) return [];
    return [generateFromTemplate(spec, {
      grade, difficulty, count: limit, baseSeed, config: row.config as TemplateSafeConfig,
    }).variations.map((variation) => ({
      template_id: spec.id, template_version: spec.version, category_id: ids.categoryId, topic_id: ids.topicId,
      text: variation.text, options: variation.options, correct: variation.correct, explanation: variation.explanation,
      seed: variation.seed, parameters: variation.parameters,
    }))];
  });
  const rows = Array.from({ length: limit }, (_, index) => groups.flatMap((group) => group[index] ? [group[index]] : []))
    .flat().slice(0, limit);
  if (!rows.length) return { error: "No eligible approved template produced questions for this category and difficulty." };
  const { data, error } = await supabase.rpc("admin_save_replenishment", {
    p_grade: grade, p_category: category, p_difficulty: difficulty, p_seed: baseSeed, p_rows: rows,
  });
  if (error) return { error: error.message };
  revalidatePath(bankPath);
  revalidatePath(reviewPath);
  revalidatePath("/admin/question-alerts");
  return { message: `${data.saved_count} questions added to the review queue.` };
}

export async function updateTemplateAction(
  _: TemplateActionState,
  form: FormData,
): Promise<TemplateActionState> {
  const { supabase } = await requireAdmin();
  const templateId = String(form.get("templateId") ?? "").trim();
  const version = Number(form.get("version"));
  const action = String(form.get("action") ?? "").trim();
  const reason = String(form.get("reason") ?? "").trim() || null;
  if (action === "approve" && !form.has("teacherReviewed")) {
    return { error: "Confirm teacher review before approving this template." };
  }

  const spec = getTemplateById(templateId);
  if (!spec || !Number.isInteger(version)) {
    return { error: "Invalid template reference." };
  }

  if (action === "sample") {
    const { templates } = await syncAndListTemplates();
    const active = templates.find((row) => row.template_id === templateId && row.version === version);
    if (!active?.enabled || version !== spec.version) return { error: "Enable the current template version before previewing." };
    const res = generateFromTemplate(spec, {
      grade: spec.grades[0],
      difficulty: spec.difficulties[0],
      count: 3,
      baseSeed: `sample-${Date.now()}`,
      config: active.config as TemplateSafeConfig,
    });
    return { samples: res.variations, message: `Generated ${res.generatedCount} sample variation(s).` };
  }

  if (action === "multiseed") {
    const { templates } = await syncAndListTemplates();
    const active = templates.find((row) => row.template_id === templateId && row.version === version);
    if (!active?.enabled || version !== spec.version) return { error: "Enable the current template version before testing." };
    const seeds = ["ms-1", "ms-2", "ms-3", "ms-4", "ms-5"];
    let totalGenerated = 0;
    let deterministicMatch = true;
    let allValid = true;
    for (const grade of spec.grades) for (const difficulty of spec.difficulties) for (const s of seeds) {
      const options = { grade, difficulty, count: 5, baseSeed: s, config: active.config as TemplateSafeConfig };
      const r1 = generateFromTemplate(spec, options);
      const r2 = generateFromTemplate(spec, options);
      totalGenerated += r1.generatedCount;
      allValid &&= r1.generatedCount === options.count;
      if (JSON.stringify(r1.variations.map((v) => v.normalizedHash)) !== JSON.stringify(r2.variations.map((v) => v.normalizedHash))) {
        deterministicMatch = false;
      }
    }
    return {
      multiseedReport: {
        seedsTested: seeds.length,
        totalGenerated,
        deterministicMatch,
        allValid,
      },
      message: `Multiseed test complete across ${seeds.length} seeds (${totalGenerated} variations).`,
    };
  }

  let configPayload: Record<string, unknown> | null = null;
  if (action === "save_config") {
    const rawConfig = String(form.get("config") ?? "{}").trim();
    try {
      const parsed = JSON.parse(rawConfig);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return { error: "Configuration must be a JSON object." };
      }
      configPayload = parsed as Record<string, unknown>;
      if (version !== spec.version || !validTemplateConfig(spec, configPayload)) {
        return { error: "Only the current template’s supported settings can be saved." };
      }
    } catch {
      return { error: "Invalid JSON in template configuration." };
    }
  }

  const { error } = await supabase.rpc("admin_update_template", {
    p_template_id: templateId,
    p_version: version,
    p_action: action,
    p_config: configPayload,
    p_reason: action === "approve" ? "Teacher review confirmed for sample answers and syllabus fit." : reason,
  });

  if (error) {
    return { error: error.message };
  }

  revalidatePath(templatesPath);
  revalidatePath(generatorPath);
  return { message: `Template ${templateId} v${version} updated (${action}).` };
}
