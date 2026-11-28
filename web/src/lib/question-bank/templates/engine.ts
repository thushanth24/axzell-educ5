import { computeTemplateFingerprint } from "../normalization";
import type { OneBasedOptionPosition, ZeroBasedOptionIndex } from "../schema-v1";
import { validateQuestionContent, type Difficulty } from "../validation";
import { createSeededRng, type SeededRng } from "./prng";

export type TemplateSafeConfig = {
  minScale?: number;
  maxScale?: number;
};

export type TemplateRenderInput = {
  grade: 4 | 5;
  difficulty: Difficulty;
  rng: SeededRng;
  config?: TemplateSafeConfig;
};

export type TemplateRenderOutput = {
  parameters: Record<string, string | number | boolean>;
  question: string;
  correctOption: string;
  distractors: [string, string, string];
  explanation: string;
};

export type TemplateSpec = {
  id: string;
  version: number;
  name: string;
  categorySlug: string;
  topicSlug: string;
  subtopicSlug?: string | null;
  grades: readonly (4 | 5)[];
  difficulties: readonly Difficulty[];
  defaultConfig: TemplateSafeConfig;
  render: (input: TemplateRenderInput) => TemplateRenderOutput | null;
};

export type GeneratedVariation = {
  slotIndex: number;
  templateId: string;
  templateVersion: number;
  grade: 4 | 5;
  difficulty: Difficulty;
  categorySlug: string;
  topicSlug: string;
  subtopicSlug: string | null;
  seed: string;
  parameters: Record<string, string | number | boolean>;
  templateFingerprint: string;
  normalizedHash: string;
  text: string;
  options: [string, string, string, string];
  correct: OneBasedOptionPosition;
  correctAnswerIndex: ZeroBasedOptionIndex;
  explanation: string;
};

export type GenerationBatchResult = {
  variations: GeneratedVariation[];
  requestedCount: number;
  generatedCount: number;
  shortfall: number;
  attemptsUsed: number;
  shortfallReason: string | null;
};

export const SUPPORTED_GENERATION_COUNTS = [25, 50, 100, 250, 500] as const;

export function validTemplateConfig(template: TemplateSpec, value: Record<string, unknown>): boolean {
  if (!("minScale" in template.defaultConfig)) return Object.keys(value).length === 0;
  const min = value.minScale ?? template.defaultConfig.minScale;
  const max = value.maxScale ?? template.defaultConfig.maxScale;
  return Object.keys(value).every((key) => key === "minScale" || key === "maxScale")
    && typeof min === "number" && typeof max === "number"
    && Number.isInteger(min) && Number.isInteger(max) && min >= 1 && min <= max && max <= 10
    && !Object.values(value).includes(null);
}

function equivalentAnswerKey(input: string): string {
  const text = input.trim();
  const fraction = /^(-?\d+)(?:\/(\d+))?$/.exec(text);
  if (fraction) {
    const numerator = Number(fraction[1]);
    const denominator = Number(fraction[2] ?? 1);
    if (denominator > 0) {
      let a = Math.abs(numerator);
      let b = denominator;
      while (b !== 0) [a, b] = [b, a % b];
      return `rational:${numerator / a}/${denominator / a}`;
    }
  }
  const duration = /^(\d+) மணி(?: (\d+) நிமிடம்)?$/.exec(text);
  return duration ? `minutes:${Number(duration[1]) * 60 + Number(duration[2] ?? 0)}` : text;
}

export function renderSeededVariation(
  template: TemplateSpec, grade: 4 | 5, difficulty: Difficulty, seed: string, config: TemplateSafeConfig = {},
): GeneratedVariation | null {
  if (!template.grades.includes(grade) || !template.difficulties.includes(difficulty) || !validTemplateConfig(template, config)) return null;
  const rng = createSeededRng(seed);
  const row = template.render({ grade, difficulty, rng, config: { ...template.defaultConfig, ...config } });
  if (!row) return null;
  const answers = [row.correctOption, ...row.distractors];
  if (new Set(answers.map(equivalentAnswerKey)).size !== 4) return null;
  const shuffled = rng.shuffle(answers.map((text, index) => ({ text, correct: index === 0 })));
  const validated = validateQuestionContent({
    grade, language: "ta", difficulty, text: row.question, options: shuffled.map((entry) => entry.text),
    correctZeroBased: shuffled.findIndex((entry) => entry.correct), explanation: row.explanation,
    templateId: template.id, templateVersion: template.version, seed, parameters: row.parameters,
  });
  const fingerprint = computeTemplateFingerprint(template.id, template.version, row.parameters);
  if (!validated.ok || !fingerprint) return null;
  return {
    slotIndex: 0, templateId: template.id, templateVersion: template.version, grade, difficulty,
    categorySlug: template.categorySlug, topicSlug: template.topicSlug, subtopicSlug: template.subtopicSlug ?? null,
    seed, parameters: row.parameters, templateFingerprint: fingerprint, normalizedHash: validated.value.normalizedHash,
    text: validated.value.text, options: validated.value.options, correct: validated.value.correct,
    correctAnswerIndex: validated.value.correctAnswerIndex, explanation: validated.value.explanation,
  };
}

export function generateFromTemplate(
  template: TemplateSpec,
  options: {
    grade: 4 | 5;
    difficulty: Difficulty;
    count: number;
    baseSeed: string;
    config?: TemplateSafeConfig;
    existingFingerprints?: ReadonlySet<string>;
    maxAttempts?: number;
  },
): GenerationBatchResult {
  if (!template.grades.includes(options.grade)) {
    return {
      variations: [],
      requestedCount: options.count,
      generatedCount: 0,
      shortfall: options.count,
      attemptsUsed: 0,
      shortfallReason: `Template ${template.id} does not support Grade ${options.grade}.`,
    };
  }
  if (!template.difficulties.includes(options.difficulty)) {
    return {
      variations: [],
      requestedCount: options.count,
      generatedCount: 0,
      shortfall: options.count,
      attemptsUsed: 0,
      shortfallReason: `Template ${template.id} does not support ${options.difficulty} difficulty.`,
    };
  }

  const targetCount = Math.max(1, Math.min(500, Math.trunc(options.count)));
  const maxAttempts = options.maxAttempts ?? Math.max(40, targetCount * 15);
  const seenFingerprints = new Set<string>(options.existingFingerprints ?? []);
  const seenHashes = new Set<string>();
  const variations: GeneratedVariation[] = [];

  let attemptsUsed = 0;
  for (let attempt = 0; attempt < maxAttempts && variations.length < targetCount; attempt++) {
    attemptsUsed++;
    const variationSeed = `${options.baseSeed}:${template.id}:v${template.version}:g${options.grade}:${options.difficulty}:a${attempt}`;
    const variation = renderSeededVariation(template, options.grade, options.difficulty, variationSeed, options.config);
    if (!variation || seenFingerprints.has(variation.templateFingerprint) || seenHashes.has(variation.normalizedHash)) continue;
    seenFingerprints.add(variation.templateFingerprint);
    seenHashes.add(variation.normalizedHash);
    variations.push({ ...variation, slotIndex: variations.length });
  }

  const shortfall = targetCount - variations.length;
  return {
    variations,
    requestedCount: targetCount,
    generatedCount: variations.length,
    shortfall,
    attemptsUsed,
    shortfallReason:
      shortfall > 0
        ? `Generated ${variations.length} of ${targetCount} unique variations after ${attemptsUsed} bounded attempts (${shortfall} shortfall).`
        : null,
  };
}
