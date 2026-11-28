import { createHash } from "node:crypto";

const TAMIL_LETTER = /[ஃஅ-ஔக-ஹ]/;
const INVISIBLE_MARKS = /[\uFEFF\u200B]/g;
const WHITESPACE_RUN = /[\s\u00A0]+/g;

export function normalizeTamilText(value: string): string {
  return value.replace(INVISIBLE_MARKS, "").normalize("NFC").replace(WHITESPACE_RUN, " ").trim();
}

export function normalizeOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.replace(INVISIBLE_MARKS, "").normalize("NFC").trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function hasTamilLetter(value: string): boolean {
  return TAMIL_LETTER.test(value);
}

export function compareCodePoints(a: string, b: string): number {
  if (a === b) return 0;
  const iterA = a[Symbol.iterator]();
  const iterB = b[Symbol.iterator]();
  while (true) {
    const nextA = iterA.next();
    const nextB = iterB.next();
    if (nextA.done && nextB.done) return 0;
    if (nextA.done) return -1;
    if (nextB.done) return 1;
    const cpA = nextA.value.codePointAt(0)!;
    const cpB = nextB.value.codePointAt(0)!;
    if (cpA !== cpB) return cpA < cpB ? -1 : 1;
  }
}

export function computeQuestionHash(input: {
  grade: 4 | 5;
  text: string;
  options: readonly [string, string, string, string];
  correctIndexZeroBased: 0 | 1 | 2 | 3;
}): string {
  const normBody = normalizeTamilText(input.text);
  const normOptions = input.options.map(normalizeTamilText);
  const normCorrect = normOptions[input.correctIndexZeroBased];
  const sortedOptions = [...normOptions].sort(compareCodePoints);
  const canonical = JSON.stringify([input.grade, normBody, sortedOptions, normCorrect]);
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

function canonicalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalizeValue);
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record).sort(compareCodePoints).map((key) => [key, canonicalizeValue(record[key])]),
    );
  }
  return value;
}

export function computeTemplateFingerprint(
  templateId: string | null | undefined,
  templateVersion: number | null | undefined,
  parameters: Record<string, unknown> | null | undefined,
): string | null {
  if (!templateId) return null;
  const canonical = JSON.stringify([
    templateId,
    templateVersion ?? null,
    canonicalizeValue(parameters ?? {}),
  ]);
  return createHash("sha256").update(canonical, "utf8").digest("hex");
}

export function questionTrigrams(text: string): Set<string> {
  const normalized = normalizeTamilText(text).toLowerCase();
  const padded = Array.from(`  ${normalized} `);
  const set = new Set<string>();
  for (let i = 0; i <= padded.length - 3; i++) {
    set.add(padded[i] + padded[i + 1] + padded[i + 2]);
  }
  return set;
}

export function trigramSimilarity(a: string, b: string): number {
  return trigramSetSimilarity(questionTrigrams(a), questionTrigrams(b));
}

export function trigramSetSimilarity(setA: Set<string>, setB: Set<string>): number {
  if (setA.size > setB.size) [setA, setB] = [setB, setA];
  if (setA.size === 0 && setB.size === 0) return 1;
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  for (const gram of setA) {
    if (setB.has(gram)) intersection++;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}
