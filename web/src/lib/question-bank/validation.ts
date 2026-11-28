import {
  computeQuestionHash,
  computeTemplateFingerprint,
  hasTamilLetter,
  normalizeOptionalText,
  normalizeTamilText,
  questionTrigrams,
  trigramSetSimilarity,
} from "./normalization";
import {
  oneBasedToZeroBasedIndex,
  QUESTION_IMPORT_SCHEMA_VERSION,
  zeroBasedToOneBasedIndex,
  type OneBasedOptionPosition,
  type ZeroBasedOptionIndex,
} from "./schema-v1";

export type Difficulty = "easy" | "medium" | "hard";

export type TaxonomyCategory = {
  id: string;
  slug: string;
  name_ta: string;
  active: boolean;
};

export type TaxonomyTopic = {
  id: string;
  category_id: string;
  parent_id: string | null;
  slug: string;
  name_ta: string;
  grades: (4 | 5)[];
  active: boolean;
};

export type TaxonomyCatalog = {
  categories: TaxonomyCategory[];
  topics: TaxonomyTopic[];
};

export type QuestionContentInput = {
  grade: number;
  language?: string;
  difficulty: string;
  text: string;
  options: unknown[];
  correctOneBased?: number;
  correctZeroBased?: number;
  explanation: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  youtubeId?: string | null;
  sourceReference?: string | null;
  sourcePermission?: string | null;
  templateId?: string | null;
  templateVersion?: number | null;
  seed?: string | null;
  parameters?: Record<string, unknown> | null;
};

export type ValidatedQuestionContent = {
  grade: 4 | 5;
  language: "ta";
  difficulty: Difficulty;
  text: string;
  options: [string, string, string, string];
  correct: OneBasedOptionPosition;
  correctAnswerIndex: ZeroBasedOptionIndex;
  explanation: string;
  imageUrl: string | null;
  imageAlt: string | null;
  youtubeId: string | null;
  sourceReference: string | null;
  sourcePermission: string | null;
  templateId: string | null;
  templateVersion: number | null;
  seed: string | null;
  parameters: Record<string, unknown> | null;
  normalizedHash: string;
  templateFingerprint: string | null;
};

const VALID_DIFFICULTIES = new Set<string>(["easy", "medium", "hard"]);
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const YOUTUBE_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export function isValidHttpsImageUrl(image: string): boolean {
  if (!image || image.length > 1000 || /\s|\\/.test(image)) return false;
  if (!URL.canParse(image)) return false;
  const parsed = new URL(image);
  return parsed.protocol === "https:" && !parsed.username && !parsed.password;
}

export function validateQuestionContent(input: QuestionContentInput):
  | { ok: true; value: ValidatedQuestionContent }
  | { ok: false; errors: string[] } {
  const errors: string[] = [];

  const grade = input.grade === 4 || input.grade === 5 ? input.grade : null;
  if (!grade) errors.push("Grade must be 4 or 5.");

  const language = input.language ?? "ta";
  if (language !== "ta") errors.push("Language must be 'ta'.");

  const difficulty = VALID_DIFFICULTIES.has(input.difficulty) ? (input.difficulty as Difficulty) : null;
  if (!difficulty) errors.push("Difficulty must be easy, medium, or hard.");

  const text = typeof input.text === "string" ? normalizeTamilText(input.text) : "";
  if (!text || text.length > 1600 || !hasTamilLetter(text)) {
    errors.push("Enter a Tamil question between 1 and 1600 characters.");
  }

  const explanation = typeof input.explanation === "string" ? normalizeTamilText(input.explanation) : "";
  if (!explanation || explanation.length > 2000 || !hasTamilLetter(explanation)) {
    errors.push("Enter a Tamil explanation between 1 and 2000 characters.");
  }

  let normalizedOptions: [string, string, string, string] | null = null;
  if (!Array.isArray(input.options) || input.options.length !== 4) {
    errors.push("Provide exactly 4 options.");
  } else if (input.options.some((opt) => typeof opt !== "string")) {
    errors.push("All 4 options must be strings.");
  } else {
    const cleaned = (input.options as string[]).map(normalizeTamilText);
    if (cleaned.some((opt) => opt.length === 0 || opt.length > 300)) {
      errors.push("Each option must be between 1 and 300 characters.");
    } else if (new Set(cleaned).size !== 4) {
      errors.push("All 4 options must be distinct after Tamil normalization.");
    } else {
      normalizedOptions = cleaned as [string, string, string, string];
    }
  }

  let correct: OneBasedOptionPosition | null = null;
  let correctAnswerIndex: ZeroBasedOptionIndex | null = null;
  if (input.correctZeroBased !== undefined) {
    correct = zeroBasedToOneBasedIndex(input.correctZeroBased);
    correctAnswerIndex = correct ? oneBasedToZeroBasedIndex(correct) : null;
    if (!correct) errors.push("correctAnswerIndex must be an integer from 0 to 3.");
  } else if (input.correctOneBased !== undefined) {
    correct = input.correctOneBased >= 1 && input.correctOneBased <= 4 && Number.isInteger(input.correctOneBased)
      ? (input.correctOneBased as OneBasedOptionPosition)
      : null;
    correctAnswerIndex = correct ? oneBasedToZeroBasedIndex(correct) : null;
    if (!correct) errors.push("Correct choice must be between 1 and 4.");
  } else {
    errors.push("Correct answer index is required.");
  }

  const imageUrl = normalizeOptionalText(input.imageUrl);
  const imageAlt = normalizeOptionalText(input.imageAlt);
  if (Boolean(imageUrl) !== Boolean(imageAlt)) {
    errors.push("Image URL and image alt text must both be provided or both be omitted.");
  } else if (imageUrl && (!isValidHttpsImageUrl(imageUrl) || (imageAlt?.length ?? 0) > 300)) {
    errors.push("Image URL must be a valid HTTPS URL (<= 1000 chars) with alt text (<= 300 chars).");
  }

  const youtubeId = normalizeOptionalText(input.youtubeId);
  if (youtubeId && !YOUTUBE_PATTERN.test(youtubeId)) {
    errors.push("YouTube video ID must be 11 valid characters.");
  }

  const sourceReference = normalizeOptionalText(input.sourceReference);
  const sourcePermission = normalizeOptionalText(input.sourcePermission);
  if (sourceReference && sourceReference.length > 500) {
    errors.push("Source reference must be 500 characters or fewer.");
  }
  if (sourcePermission && sourcePermission.length > 500) {
    errors.push("Source permission must be 500 characters or fewer.");
  }

  const templateId = normalizeOptionalText(input.templateId);
  if (templateId && templateId.length > 120) {
    errors.push("Template ID must be 120 characters or fewer.");
  }
  let templateVersion: number | null = null;
  if (input.templateVersion !== undefined && input.templateVersion !== null) {
    if (!Number.isInteger(input.templateVersion) || input.templateVersion < 1 || input.templateVersion > 2147483647) {
      errors.push("Template version must be a positive integer.");
    } else {
      templateVersion = input.templateVersion;
    }
  }
  const seed = normalizeOptionalText(input.seed);
  if (seed && seed.length > 200) {
    errors.push("Seed must be 200 characters or fewer.");
  }
  let parameters: Record<string, unknown> | null = null;
  if (input.parameters !== undefined && input.parameters !== null) {
    if (typeof input.parameters !== "object" || Array.isArray(input.parameters)) {
      errors.push("Template parameters must be a JSON object.");
    } else {
      parameters = input.parameters;
    }
  }
  if ((templateId || templateVersion !== null || seed || parameters) && (!templateId || templateVersion === null || !parameters)) {
    errors.push("Template metadata requires an ID, a positive version, and a JSON parameters object.");
  }

  if (errors.length > 0 || !grade || !difficulty || !normalizedOptions || !correct || correctAnswerIndex === null) {
    return { ok: false, errors };
  }

  const normalizedHash = computeQuestionHash({
    grade,
    text,
    options: normalizedOptions,
    correctIndexZeroBased: correctAnswerIndex,
  });
  const templateFingerprint = computeTemplateFingerprint(templateId, templateVersion, parameters);

  return {
    ok: true,
    value: {
      grade,
      language: "ta",
      difficulty,
      text,
      options: normalizedOptions,
      correct,
      correctAnswerIndex,
      explanation,
      imageUrl,
      imageAlt,
      youtubeId,
      sourceReference,
      sourcePermission,
      templateId,
      templateVersion,
      seed,
      parameters,
      normalizedHash,
      templateFingerprint,
    },
  };
}

export type TaxonomyResolution =
  | {
    ok: true;
    categoryId: string;
    topicId: string;
    categoryName: string;
    topicName: string;
    subtopicName: string | null;
  }
  | {
    ok: false;
    error: string;
    unmappedKey: string | null;
  };

export type TaxonomyMappingEntry = {
  categoryId: string;
  topicId: string;
};

export function makeTaxonomyKey(category: string | null, topic: string | null, subtopic: string | null): string {
  return `${category ?? ""}::${topic ?? ""}::${subtopic ?? ""}`;
}

export function resolveTaxonomyByIds(
  taxonomy: TaxonomyCatalog,
  grade: 4 | 5,
  categoryId: string,
  topicId: string,
): TaxonomyResolution {
  const category = taxonomy.categories.find((c) => c.id === categoryId && c.active);
  if (!category) return { ok: false, error: "Choose an active category.", unmappedKey: null };

  const topic = taxonomy.topics.find((t) => t.id === topicId && t.category_id === category.id && t.active && t.grades.includes(grade));
  if (!topic) return { ok: false, error: "Choose an active topic available in this grade.", unmappedKey: null };

  if (topic.parent_id) {
    const parent = taxonomy.topics.find((p) => p.id === topic.parent_id && p.category_id === category.id && p.active && p.grades.includes(grade));
    if (!parent) return { ok: false, error: "Parent topic is inactive or unavailable in this grade.", unmappedKey: null };
    return {
      ok: true,
      categoryId: category.id,
      topicId: topic.id,
      categoryName: category.name_ta,
      topicName: parent.name_ta,
      subtopicName: topic.name_ta,
    };
  }

  return {
    ok: true,
    categoryId: category.id,
    topicId: topic.id,
    categoryName: category.name_ta,
    topicName: topic.name_ta,
    subtopicName: null,
  };
}

export function resolveTaxonomyBySlugs(
  taxonomy: TaxonomyCatalog,
  grade: 4 | 5,
  categorySlug: string | null,
  topicSlug: string | null,
  subtopicSlug: string | null,
  mapping?: Record<string, TaxonomyMappingEntry>,
): TaxonomyResolution {
  const key = makeTaxonomyKey(categorySlug, topicSlug, subtopicSlug);
  const mapped = mapping?.[key];
  if (mapped && mapped.categoryId && mapped.topicId) {
    return resolveTaxonomyByIds(taxonomy, grade, mapped.categoryId, mapped.topicId);
  }

  if (!categorySlug || !topicSlug) {
    return {
      ok: false,
      error: "Category and topic are required (map legacy or unclassified rows before importing).",
      unmappedKey: key,
    };
  }
  if (!SLUG_PATTERN.test(categorySlug) || !SLUG_PATTERN.test(topicSlug) || (subtopicSlug && !SLUG_PATTERN.test(subtopicSlug))) {
    return {
      ok: false,
      error: "Category, topic, and subtopic must be valid lowercase slugs.",
      unmappedKey: key,
    };
  }

  const category = taxonomy.categories.find((c) => c.slug === categorySlug && c.active);
  if (!category) {
    return { ok: false, error: `Unknown or inactive category '${categorySlug}'.`, unmappedKey: key };
  }

  const topLevelTopic = taxonomy.topics.find(
    (t) => t.category_id === category.id && t.parent_id === null && t.slug === topicSlug && t.active && t.grades.includes(grade),
  );
  if (!topLevelTopic) {
    return { ok: false, error: `Topic '${topicSlug}' is unavailable for Grade ${grade} in '${categorySlug}'.`, unmappedKey: key };
  }

  if (subtopicSlug) {
    const subtopic = taxonomy.topics.find(
      (t) => t.category_id === category.id && t.parent_id === topLevelTopic.id && t.slug === subtopicSlug && t.active && t.grades.includes(grade),
    );
    if (!subtopic) {
      return { ok: false, error: `Subtopic '${subtopicSlug}' is unavailable for Grade ${grade} under '${topicSlug}'.`, unmappedKey: key };
    }
    return {
      ok: true,
      categoryId: category.id,
      topicId: subtopic.id,
      categoryName: category.name_ta,
      topicName: topLevelTopic.name_ta,
      subtopicName: subtopic.name_ta,
    };
  }

  return {
    ok: true,
    categoryId: category.id,
    topicId: topLevelTopic.id,
    categoryName: category.name_ta,
    topicName: topLevelTopic.name_ta,
    subtopicName: null,
  };
}

export type UnmappedTaxonomyGroup = {
  key: string;
  categorySlug: string | null;
  topicSlug: string | null;
  subtopicSlug: string | null;
  rowIndices: number[];
  grades: (4 | 5)[];
};

export type ImportNearMatch = {
  source: "input" | "bank";
  matchRowIndex?: number;
  bankId?: string;
  grade: 4 | 5;
  text: string;
  similarity: number;
};

export type ValidatedImportRow = {
  rowIndex: number;
  rawCategory: string | null;
  rawTopic: string | null;
  rawSubtopic: string | null;
  valid: boolean;
  errors: string[];
  unmappedKey: string | null;
  content: ValidatedQuestionContent | null;
  taxonomy: {
    categoryId: string;
    topicId: string;
    categoryName: string;
    topicName: string;
    subtopicName: string | null;
  } | null;
  duplicateInInputOfRow: number | null;
  nearMatchesInInput: ImportNearMatch[];
};

export type ImportDryRunParseResult =
  | { ok: false; fatalError: string }
  | {
    ok: true;
    rows: ValidatedImportRow[];
    unmappedGroups: UnmappedTaxonomyGroup[];
  };

export function parseAndValidateImportJson(
  rawJsonText: string,
  taxonomy: TaxonomyCatalog,
  options: {
    maxBytes: number;
    maxRows: number;
    nearMatchThreshold: number;
    taxonomyMapping?: Record<string, TaxonomyMappingEntry>;
    includeNearMatches?: boolean;
  },
): ImportDryRunParseResult {
  const byteLength = Buffer.byteLength(rawJsonText, "utf8");
  if (byteLength === 0) {
    return { ok: false, fatalError: "Provide a JSON file or paste JSON content to validate." };
  }
  if (byteLength > options.maxBytes) {
    return {
      ok: false,
      fatalError: `JSON payload exceeds the ${Math.round(options.maxBytes / 1024)} KB limit.`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJsonText);
  } catch {
    return { ok: false, fatalError: "Invalid JSON syntax. Check commas, quotes, and brackets." };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, fatalError: "Root JSON value must be an object with schemaVersion and questions." };
  }

  const root = parsed as Record<string, unknown>;
  if (root.schemaVersion !== QUESTION_IMPORT_SCHEMA_VERSION) {
    return {
      ok: false,
      fatalError: `Unsupported or missing schemaVersion. Expected schemaVersion: ${QUESTION_IMPORT_SCHEMA_VERSION}.`,
    };
  }

  if (!Array.isArray(root.questions) || root.questions.length === 0) {
    return { ok: false, fatalError: "The 'questions' field must be a non-empty array." };
  }

  if (root.questions.length > options.maxRows) {
    return {
      ok: false,
      fatalError: `Import exceeds the maximum of ${options.maxRows} rows per batch (received ${root.questions.length}).`,
    };
  }

  const seenHashes = new Map<string, number>();
  const seenTemplates = new Map<string, number>();
  const validTextsForSimilarity: Record<4 | 5, { rowIndex: number; text: string; grams: Set<string> }[]> = { 4: [], 5: [] };
  const unmappedMap = new Map<string, UnmappedTaxonomyGroup>();
  const rows: ValidatedImportRow[] = [];

  for (let i = 0; i < root.questions.length; i++) {
    const item = root.questions[i];
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      rows.push({
        rowIndex: i,
        rawCategory: null,
        rawTopic: null,
        rawSubtopic: null,
        valid: false,
        errors: ["Row must be a JSON object."],
        unmappedKey: null,
        content: null,
        taxonomy: null,
        duplicateInInputOfRow: null,
        nearMatchesInInput: [],
      });
      continue;
    }

    const row = item as Record<string, unknown>;
    const rawCategory = typeof row.category === "string" ? row.category.trim() || null : null;
    const rawTopic = typeof row.topic === "string" ? row.topic.trim() || null : null;
    const rawSubtopic = typeof row.subtopic === "string" ? row.subtopic.trim() || null : null;

    const contentResult = validateQuestionContent({
      grade: row.grade as number,
      language: typeof row.language === "string" ? row.language : "",
      difficulty: typeof row.difficulty === "string" ? row.difficulty : "",
      text: typeof row.question === "string" ? row.question : "",
      options: Array.isArray(row.options) ? row.options : [],
      correctZeroBased: typeof row.correctAnswerIndex === "number" ? row.correctAnswerIndex : Number.NaN,
      explanation: typeof row.explanation === "string" ? row.explanation : "",
      imageUrl: typeof row.imageUrl === "string" ? row.imageUrl : null,
      imageAlt: typeof row.imageAlt === "string" ? row.imageAlt : null,
      youtubeId: typeof row.youtubeId === "string" ? row.youtubeId : null,
      sourceReference: typeof row.sourceReference === "string" ? row.sourceReference : null,
      sourcePermission: typeof row.sourcePermission === "string" ? row.sourcePermission : null,
      templateId: typeof row.templateId === "string" ? row.templateId : null,
      templateVersion: typeof row.templateVersion === "number" ? row.templateVersion : null,
      seed: typeof row.seed === "string" ? row.seed : null,
      parameters: row.parameters && typeof row.parameters === "object" && !Array.isArray(row.parameters)
        ? (row.parameters as Record<string, unknown>)
        : row.parameters === null || row.parameters === undefined
          ? null
          : (row.parameters as Record<string, unknown>),
    });

    const errors = contentResult.ok ? [] : [...contentResult.errors];
    const validGrade = row.grade === 4 || row.grade === 5 ? row.grade : null;

    let resolvedTaxonomy: ValidatedImportRow["taxonomy"] = null;
    let unmappedKey: string | null = null;
    if (validGrade) {
      const taxRes = resolveTaxonomyBySlugs(
        taxonomy,
        validGrade,
        rawCategory,
        rawTopic,
        rawSubtopic,
        options.taxonomyMapping,
      );
      if (taxRes.ok) {
        resolvedTaxonomy = {
          categoryId: taxRes.categoryId,
          topicId: taxRes.topicId,
          categoryName: taxRes.categoryName,
          topicName: taxRes.topicName,
          subtopicName: taxRes.subtopicName,
        };
      } else {
        errors.push(taxRes.error);
        if (taxRes.unmappedKey) {
          unmappedKey = taxRes.unmappedKey;
          const existingGroup = unmappedMap.get(taxRes.unmappedKey);
          if (existingGroup) {
            existingGroup.rowIndices.push(i);
            if (!existingGroup.grades.includes(validGrade)) existingGroup.grades.push(validGrade);
          } else {
            unmappedMap.set(taxRes.unmappedKey, {
              key: taxRes.unmappedKey,
              categorySlug: rawCategory,
              topicSlug: rawTopic,
              subtopicSlug: rawSubtopic,
              rowIndices: [i],
              grades: [validGrade],
            });
          }
        }
      }
    }

    let duplicateInInputOfRow: number | null = null;
    const nearMatchesInInput: ImportNearMatch[] = [];

    if (contentResult.ok && resolvedTaxonomy) {
      const { normalizedHash: hash, templateFingerprint, grade, text } = contentResult.value;
      const templateKey = templateFingerprint ? `${grade}:${templateFingerprint}` : null;
      duplicateInInputOfRow = seenHashes.get(hash) ?? (templateKey ? seenTemplates.get(templateKey) : undefined) ?? null;
      if (duplicateInInputOfRow === null) {
        seenHashes.set(hash, i);
        if (templateKey) seenTemplates.set(templateKey, i);
      }

      if (options.includeNearMatches !== false && duplicateInInputOfRow === null) {
        const grams = questionTrigrams(text);
        for (const prev of validTextsForSimilarity[grade]) {
          if (Math.min(prev.grams.size, grams.size) / Math.max(prev.grams.size, grams.size) < options.nearMatchThreshold) continue;
          const sim = trigramSetSimilarity(prev.grams, grams);
          if (sim >= options.nearMatchThreshold) {
            nearMatchesInInput.push({
              source: "input",
              matchRowIndex: prev.rowIndex,
              grade,
              text: prev.text,
              similarity: Math.round(sim * 100) / 100,
            });
          }
        }
        nearMatchesInInput.sort((a, b) => b.similarity - a.similarity);
        nearMatchesInInput.splice(3);
        validTextsForSimilarity[grade].push({ rowIndex: i, text: text.slice(0, 220), grams });
      }
    }

    rows.push({
      rowIndex: i,
      rawCategory,
      rawTopic,
      rawSubtopic,
      valid: errors.length === 0 && contentResult.ok && resolvedTaxonomy !== null,
      errors,
      unmappedKey,
      content: contentResult.ok ? contentResult.value : null,
      taxonomy: resolvedTaxonomy,
      duplicateInInputOfRow,
      nearMatchesInInput,
    });
  }

  return {
    ok: true,
    rows,
    unmappedGroups: Array.from(unmappedMap.values()),
  };
}
