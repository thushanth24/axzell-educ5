"use server";

import { createHash, randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/admin";
import { getImportLimits } from "@/lib/question-bank/schema-v1";
import {
  parseAndValidateImportJson,
  type ImportNearMatch,
  type TaxonomyCatalog,
  type TaxonomyMappingEntry,
  type UnmappedTaxonomyGroup,
} from "@/lib/question-bank/validation";
import { bankPath, importPath, reviewPath } from "./bank-model";

export type DryRunRowPreview = {
  rowIndex: number;
  rawCategory: string | null;
  rawTopic: string | null;
  rawSubtopic: string | null;
  valid: boolean;
  errors: string[];
  unmappedKey: string | null;
  grade: 4 | 5 | null;
  difficulty: string | null;
  text: string | null;
  options: string[];
  correctOneBased: number | null;
  correctZeroBased: number | null;
  explanation: string | null;
  categoryName: string | null;
  topicName: string | null;
  subtopicName: string | null;
  normalizedHash: string | null;
  duplicateInInputOfRow: number | null;
  exactMatchBankId: string | null;
  templateMatchBankId: string | null;
  nearMatches: ImportNearMatch[];
  selectable: boolean;
};

export type DryRunState = {
  error?: string;
  confirmationToken?: string;
  filename?: string;
  threshold?: number;
  taxonomyMapping?: Record<string, TaxonomyMappingEntry>;
  unmappedGroups?: UnmappedTaxonomyGroup[];
  rows?: DryRunRowPreview[];
  summary?: {
    total: number;
    valid: number;
    invalid: number;
    exactDuplicates: number;
    nearMatches: number;
    selectable: number;
  };
};

export type CommitImportState = {
  error?: string;
  batch?: {
    id: string;
    status: string;
    total_rows: number;
    valid_rows: number;
    selected_rows: number;
    imported_count: number;
    duplicate_count: number;
    error_count: number;
  };
};

type DbDuplicateCheckRow = {
  row_index: number;
  exact_match_bank_id: string | null;
  template_match_bank_id: string | null;
  near_matches: { bank_id: string; grade: 4 | 5; text: string; similarity: number }[];
};

function parseThreshold(raw: FormDataEntryValue | null, fallback: number): number {
  if (typeof raw !== "string") return fallback;
  const num = Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(0.95, Math.max(0.25, Math.round(num * 100) / 100));
}

function parseMapping(raw: FormDataEntryValue | null): Record<string, TaxonomyMappingEntry> {
  if (typeof raw !== "string" || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as Record<string, TaxonomyMappingEntry>;
  } catch {
    return {};
  }
}

async function readImportSource(form: FormData, maxBytes: number) {
  const file = form.get("jsonFile");
  const pasted = form.get("jsonText");
  const upload = file instanceof File && file.size ? file : null;
  if (upload && upload.size > maxBytes) {
    return { error: `Uploaded file exceeds the ${Math.round(maxBytes / 1024)} KB limit.` } as const;
  }
  const label = form.get("filename");
  const filename = (typeof label === "string" && label.trim()) || upload?.name || "Pasted JSON";
  const text = upload ? await upload.text() : typeof pasted === "string" ? pasted : "";
  return { filename: filename.slice(0, 255), text } as const;
}

export async function dryRunImportAction(form: FormData): Promise<DryRunState> {
  const { supabase } = await requireAdmin();
  const limits = getImportLimits();
  const threshold = parseThreshold(form.get("threshold"), limits.defaultThreshold);
  const taxonomyMapping = parseMapping(form.get("taxonomyMapping"));

  const source = await readImportSource(form, limits.maxBytes);
  if ("error" in source) return { error: source.error };

  const { data: taxonomyData, error: taxError } = await supabase.rpc("admin_bank_taxonomy");
  if (taxError || !taxonomyData) {
    return { error: "Unable to load taxonomy for validation." };
  }
  const taxonomy = taxonomyData as TaxonomyCatalog;

  const parsed = parseAndValidateImportJson(source.text, taxonomy, {
    maxBytes: limits.maxBytes,
    maxRows: limits.maxRows,
    nearMatchThreshold: threshold,
    taxonomyMapping,
  });

  if (!parsed.ok) {
    return { error: parsed.fatalError };
  }

  const dbCheckInputs = parsed.rows
    .filter((r) => r.valid && r.content && r.duplicateInInputOfRow === null)
    .map((r) => ({
      row_index: r.rowIndex,
      grade: r.content!.grade,
      text: r.content!.text,
      normalized_hash: r.content!.normalizedHash,
      template_id: r.content!.templateId,
      template_version: r.content!.templateVersion,
      parameters: r.content!.parameters,
    }));

  const dbMatchByRow = new Map<number, DbDuplicateCheckRow>();
  for (let offset = 0; offset < dbCheckInputs.length; offset += limits.chunkSize) {
    const slice = dbCheckInputs.slice(offset, offset + limits.chunkSize);
    const { data: dupData, error: dupError } = await supabase.rpc("admin_check_import_duplicates", {
      p_rows: slice,
      p_threshold: threshold,
    });
    if (dupError) {
      console.error("Duplicate check failed", dupError.code);
      return { error: "Duplicate detection is temporarily unavailable. Try again." };
    }
    for (const item of (dupData ?? []) as DbDuplicateCheckRow[]) {
      dbMatchByRow.set(item.row_index, item);
    }
  }

  let validCount = 0;
  let invalidCount = 0;
  let exactDupCount = 0;
  let nearMatchCount = 0;
  let selectableCount = 0;

  const previews: DryRunRowPreview[] = parsed.rows.map((r) => {
    const dbMatch = dbMatchByRow.get(r.rowIndex);
    const exactMatchBankId = dbMatch?.exact_match_bank_id ?? null;
    const templateMatchBankId = dbMatch?.template_match_bank_id ?? null;
    const isExactDup = r.duplicateInInputOfRow !== null || exactMatchBankId !== null || templateMatchBankId !== null;

    const nearMatches: ImportNearMatch[] = [
      ...r.nearMatchesInInput,
      ...(dbMatch?.near_matches ?? []).map((m) => ({
        source: "bank" as const,
        bankId: m.bank_id,
        grade: m.grade,
        text: m.text,
        similarity: m.similarity,
      })),
    ];

    const selectable = r.valid && !isExactDup;
    if (r.valid) validCount++;
    else invalidCount++;
    if (isExactDup) exactDupCount++;
    if (!isExactDup && nearMatches.length > 0) nearMatchCount++;
    if (selectable) selectableCount++;

    return {
      rowIndex: r.rowIndex,
      rawCategory: r.rawCategory,
      rawTopic: r.rawTopic,
      rawSubtopic: r.rawSubtopic,
      valid: r.valid,
      errors: r.errors,
      unmappedKey: r.unmappedKey,
      grade: r.content?.grade ?? null,
      difficulty: r.content?.difficulty ?? null,
      text: r.content?.text ?? null,
      options: r.content?.options ?? [],
      correctOneBased: r.content?.correct ?? null,
      correctZeroBased: r.content?.correctAnswerIndex ?? null,
      explanation: r.content?.explanation ?? null,
      categoryName: r.taxonomy?.categoryName ?? null,
      topicName: r.taxonomy?.topicName ?? null,
      subtopicName: r.taxonomy?.subtopicName ?? null,
      normalizedHash: r.content?.normalizedHash ?? null,
      duplicateInInputOfRow: r.duplicateInInputOfRow,
      exactMatchBankId,
      templateMatchBankId,
      nearMatches,
      selectable,
    };
  });

  return {
    confirmationToken: randomUUID(),
    filename: source.filename,
    threshold,
    taxonomyMapping,
    unmappedGroups: parsed.unmappedGroups,
    rows: previews,
    summary: {
      total: previews.length,
      valid: validCount,
      invalid: invalidCount,
      exactDuplicates: exactDupCount,
      nearMatches: nearMatchCount,
      selectable: selectableCount,
    },
  };
}

export async function commitImportAction(form: FormData): Promise<CommitImportState> {
  const { supabase } = await requireAdmin();
  if (!form.has("confirm")) {
    return { error: "Confirm the import before saving questions." };
  }

  const confirmationToken = typeof form.get("confirmationToken") === "string" ? (form.get("confirmationToken") as string).trim() : "";
  const limits = getImportLimits();
  const source = await readImportSource(form, limits.maxBytes);
  if ("error" in source) return { error: source.error };
  const threshold = parseThreshold(form.get("threshold"), limits.defaultThreshold);
  const taxonomyMapping = parseMapping(form.get("taxonomyMapping"));

  if (!confirmationToken || confirmationToken.length > 128) {
    return { error: "Missing import confirmation token. Run dry-run validation again." };
  }

  const selectedSet = new Set(
    form.getAll("selectedRow")
      .map((val) => Number(val))
      .filter((n) => Number.isInteger(n) && n >= 0),
  );
  if (selectedSet.size === 0) {
    return { error: "Select at least one valid question to import." };
  }

  const { data: taxonomyData, error: taxError } = await supabase.rpc("admin_bank_taxonomy");
  if (taxError || !taxonomyData) {
    return { error: "Unable to load taxonomy during confirmation." };
  }

  // Revalidate every row at confirmation time.
  const revalidated = parseAndValidateImportJson(source.text, taxonomyData as TaxonomyCatalog, {
    maxBytes: limits.maxBytes,
    maxRows: limits.maxRows,
    nearMatchThreshold: threshold,
    taxonomyMapping,
    includeNearMatches: false,
  });
  if (!revalidated.ok) {
    return { error: revalidated.fatalError };
  }

  const validRowsCount = revalidated.rows.filter((r) => r.valid).length;

  const rowsToImport = revalidated.rows
    .filter((r) => selectedSet.has(r.rowIndex) && r.valid && r.content && r.taxonomy && r.duplicateInInputOfRow === null)
    .map((r) => ({
      row_index: r.rowIndex,
      grade: r.content!.grade,
      category_id: r.taxonomy!.categoryId,
      topic_id: r.taxonomy!.topicId,
      difficulty: r.content!.difficulty,
      text: r.content!.text,
      options: r.content!.options,
      correct: r.content!.correct,
      explanation: r.content!.explanation,
      image_url: r.content!.imageUrl,
      image_alt: r.content!.imageAlt,
      youtube_id: r.content!.youtubeId,
      source_reference: r.content!.sourceReference,
      source_permission: r.content!.sourcePermission,
      template_id: r.content!.templateId,
      template_version: r.content!.templateVersion,
      seed: r.content!.seed,
      parameters: r.content!.parameters,
    }));

  if (rowsToImport.length === 0) {
    return { error: "None of the selected rows passed revalidation." };
  }

  const planDigest = createHash("sha256")
    .update(JSON.stringify([source.filename, threshold, revalidated.rows.length, validRowsCount, limits.chunkSize, rowsToImport]))
    .digest("hex");

  const { data: startData, error: startError } = await supabase.rpc("admin_start_import_batch", {
    p_idempotency_key: confirmationToken,
    p_plan_digest: planDigest,
    p_filename: source.filename,
    p_total_rows: revalidated.rows.length,
    p_valid_rows: validRowsCount,
    p_selected_rows: rowsToImport.length,
    p_near_match_threshold: threshold,
  });

  if (startError || !startData) {
    if (startError?.code === "22023") return { error: startError.message };
    console.error("Failed to start import batch", startError?.code);
    return { error: "Could not start the import batch. Try again." };
  }

  const startResult = startData as {
    batch_id: string;
    already_completed: boolean;
    batch: CommitImportState["batch"];
  };

  if (startResult.already_completed && startResult.batch) {
    return { batch: startResult.batch };
  }

  for (let i = 0, chunkIdx = 0; i < rowsToImport.length; i += limits.chunkSize, chunkIdx++) {
    const chunk = rowsToImport.slice(i, i + limits.chunkSize);
    const { error: chunkError } = await supabase.rpc("admin_import_batch_chunk", {
      p_batch_id: startResult.batch_id,
      p_chunk_index: chunkIdx,
      p_rows: chunk,
    });
    if (chunkError) {
      console.error("Failed to process import chunk", chunkIdx, chunkError.code);
      if (chunkError.code === "22023") return { error: chunkError.message };
      return { error: "An error occurred while saving an import chunk. You may safely retry." };
    }
  }

  const { data: finishData, error: finishError } = await supabase.rpc("admin_finish_import_batch", {
    p_batch_id: startResult.batch_id,
  });
  if (finishError || !finishData) {
    console.error("Failed to finalize import batch", finishError?.code);
    return { error: "Could not finalize the import. Retry with the original file and selection." };
  }

  revalidatePath(bankPath);
  revalidatePath(importPath);
  revalidatePath(reviewPath);
  return { batch: finishData as CommitImportState["batch"] };
}
