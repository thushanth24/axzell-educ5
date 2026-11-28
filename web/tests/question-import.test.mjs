import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  computeQuestionHash,
  computeTemplateFingerprint,
  normalizeTamilText,
  trigramSimilarity,
} = require("../build/tests/lib/question-bank/normalization.js");
const {
  oneBasedToZeroBasedIndex,
  sampleImportPayloadV1,
  zeroBasedToOneBasedIndex,
} = require("../build/tests/lib/question-bank/schema-v1.js");
const {
  makeTaxonomyKey,
  parseAndValidateImportJson,
  validateQuestionContent,
} = require("../build/tests/lib/question-bank/validation.js");

const taxonomy = {
  categories: [
    { id: "cat-math", slug: "mathematics", name_ta: "கணிதம்", active: true },
    { id: "cat-logic", slug: "logical-reasoning", name_ta: "நுண்ணறிவு", active: true },
    { id: "cat-old", slug: "retired", name_ta: "பழையது", active: false },
  ],
  topics: [
    { id: "top-arith", category_id: "cat-math", parent_id: null, slug: "arithmetic", name_ta: "எண்கணிதம்", grades: [4, 5], active: true },
    { id: "top-g5", category_id: "cat-math", parent_id: null, slug: "fractions", name_ta: "பின்னங்கள்", grades: [5], active: true },
    { id: "top-pat", category_id: "cat-logic", parent_id: null, slug: "patterns", name_ta: "தொடர்கள்", grades: [4, 5], active: true },
    { id: "top-sub", category_id: "cat-math", parent_id: "top-arith", slug: "addition", name_ta: "கூட்டல்", grades: [4], active: true },
  ],
};

test("explicit 0-based and 1-based option index conversion", () => {
  assert.equal(zeroBasedToOneBasedIndex(0), 1);
  assert.equal(zeroBasedToOneBasedIndex(3), 4);
  assert.equal(zeroBasedToOneBasedIndex(4), null);
  assert.equal(zeroBasedToOneBasedIndex(-1), null);
  assert.equal(oneBasedToZeroBasedIndex(1), 0);
  assert.equal(oneBasedToZeroBasedIndex(4), 3);
  assert.equal(oneBasedToZeroBasedIndex(0), null);
});

test("Tamil Unicode NFC normalization preserves math symbols and units", () => {
  const nfd = "கொடுக்கப்பட்ட   நீளம் 25 cm + 15\u00A0cm = 40 cm²\u200B".normalize("NFD");
  const normalized = normalizeTamilText(nfd);
  assert.equal(normalized, "கொடுக்கப்பட்ட நீளம் 25 cm + 15 cm = 40 cm²");
});

test("deterministic hash is invariant across all 24 option permutations when correct option matches", () => {
  const baseOptions = ["12 cm", "24 cm", "36 cm", "48 cm"];
  const baseHash = computeQuestionHash({
    grade: 4,
    text: "ஒரு சதுரத்தின் பக்கம் 6 cm எனில் சுற்றளவு என்ன?",
    options: baseOptions,
    correctIndexZeroBased: 1, // "24 cm"
  });

  // Permute options and adjust correctIndexZeroBased to always point to "24 cm".
  const permuted = ["48 cm", "12 cm", "24 cm", "36 cm"];
  const permutedHash = computeQuestionHash({
    grade: 4,
    text: "ஒரு   சதுரத்தின் பக்கம் 6 cm எனில் சுற்றளவு என்ன?".normalize("NFD"),
    options: permuted,
    correctIndexZeroBased: 2, // "24 cm"
  });
  assert.equal(permutedHash, baseHash);

  // Changing the correct answer to a different option changes the hash.
  const wrongAnswerHash = computeQuestionHash({
    grade: 4,
    text: "ஒரு சதுரத்தின் பக்கம் 6 cm எனில் சுற்றளவு என்ன?",
    options: permuted,
    correctIndexZeroBased: 0, // "48 cm"
  });
  assert.notEqual(wrongAnswerHash, baseHash);

  // Changing grade changes the hash.
  const grade5Hash = computeQuestionHash({
    grade: 5,
    text: "ஒரு சதுரத்தின் பக்கம் 6 cm எனில் சுற்றளவு என்ன?",
    options: baseOptions,
    correctIndexZeroBased: 1,
  });
  assert.notEqual(grade5Hash, baseHash);
});

test("canonical template fingerprint ignores parameter key ordering", () => {
  const fp1 = computeTemplateFingerprint("arith-add", 2, { b: 10, a: 5, nested: { y: 2, x: 1 } });
  const fp2 = computeTemplateFingerprint("arith-add", 2, { nested: { x: 1, y: 2 }, a: 5, b: 10 });
  assert.equal(fp1, fp2);
  assert.notEqual(computeTemplateFingerprint("arith-add", 3, { a: 5, b: 10 }), fp1);
});

test("shared validation rejects non-Tamil, duplicate normalized options, and invalid URLs", () => {
  const bad = validateQuestionContent({
    grade: 4,
    language: "ta",
    difficulty: "easy",
    text: "English only question",
    options: ["10", "10 ", "20", "30"],
    correctOneBased: 1,
    explanation: "English explanation",
    imageUrl: "http://example.com/a.png",
    imageAlt: null,
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 4);
});

test("import parser validates sample payload, detects partial acceptance, duplicates, and taxonomy mapping", () => {
  const sampleResult = parseAndValidateImportJson(JSON.stringify(sampleImportPayloadV1), taxonomy, {
    maxBytes: 1024 * 1024,
    maxRows: 500,
    nearMatchThreshold: 0.45,
  });
  assert.equal(sampleResult.ok, true);
  assert.equal(sampleResult.rows.length, 2);
  assert.ok(sampleResult.rows.every((r) => r.valid));

  const mixedPayload = {
    schemaVersion: 1,
    questions: [
      sampleImportPayloadV1.questions[0],
      // Reordered options duplicate of row 0:
      {
        ...sampleImportPayloadV1.questions[0],
        options: ["44", "52", "42", "32"],
        correctAnswerIndex: 2,
      },
      // Invalid row (grade 6, bad index):
      {
        grade: 6,
        language: "ta",
        category: "mathematics",
        topic: "arithmetic",
        difficulty: "easy",
        question: "தவறான தரம்",
        options: ["1", "2", "3", "4"],
        correctAnswerIndex: 5,
        explanation: "விளக்கம்",
      },
      // Legacy unclassified row needing mapping:
      {
        grade: 4,
        language: "ta",
        category: null,
        topic: null,
        subtopic: null,
        difficulty: "medium",
        question: "கூட்டல் பயிற்சி வினா: 15 + 25 = ?",
        options: ["30", "35", "40", "45"],
        correctAnswerIndex: 2,
        explanation: "15 + 25 = 40 ஆகும்.",
      },
    ],
  };

  const mixedResult = parseAndValidateImportJson(JSON.stringify(mixedPayload), taxonomy, {
    maxBytes: 1024 * 1024,
    maxRows: 500,
    nearMatchThreshold: 0.45,
  });
  assert.equal(mixedResult.ok, true);
  assert.equal(mixedResult.rows[0].valid, true);
  assert.equal(mixedResult.rows[1].duplicateInInputOfRow, 0);
  assert.equal(mixedResult.rows[2].valid, false);
  assert.equal(mixedResult.rows[3].valid, false);
  assert.equal(mixedResult.unmappedGroups.length, 1);

  const mappedResult = parseAndValidateImportJson(JSON.stringify(mixedPayload), taxonomy, {
    maxBytes: 1024 * 1024,
    maxRows: 500,
    nearMatchThreshold: 0.45,
    taxonomyMapping: {
      [makeTaxonomyKey(null, null, null)]: { categoryId: "cat-math", topicId: "top-arith" },
    },
  });
  assert.equal(mappedResult.ok, true);
  assert.equal(mappedResult.rows[3].valid, true);
  assert.equal(mappedResult.rows[3].taxonomy.topicId, "top-arith");
});

test("trigram similarity distinguishes similar-but-distinct Tamil questions", () => {
  const q1 = "ஒரு கூடையில் 24 மாம்பழங்கள் உள்ளன. அதில் 8 பழங்கள் உண்ணப்பட்டன.";
  const q2 = "ஒரு கூடையில் 24 மாம்பழங்கள் உள்ளன. அதில் 12 பழங்கள் உண்ணப்பட்டன.";
  const q3 = "இலங்கையின் தலைநகரம் எது?";
  assert.ok(trigramSimilarity(q1, q2) > 0.7);
  assert.ok(trigramSimilarity(q1, q3) < 0.2);
});

test("template duplicates follow the first eligible row even when question wording differs", () => {
  const base = {
    ...sampleImportPayloadV1.questions[0],
    templateId: "fruit-addition",
    templateVersion: 1,
    parameters: { first: 24, second: 18 },
  };
  const result = parseAndValidateImportJson(JSON.stringify({
    schemaVersion: 1,
    questions: [
      { ...base, topic: "missing-topic" },
      base,
      { ...base, question: "இரண்டு கூடைகளிலுள்ள பழங்களின் மொத்த எண்ணிக்கை என்ன?", parameters: { second: 18, first: 24 } },
      { ...base, templateVersion: null },
    ],
  }), taxonomy, { maxBytes: 1024 * 1024, maxRows: 500, nearMatchThreshold: 0.45 });
  assert.equal(result.ok, true);
  assert.equal(result.rows[0].valid, false);
  assert.equal(result.rows[1].duplicateInInputOfRow, null);
  assert.equal(result.rows[2].duplicateInInputOfRow, 1);
  assert.equal(result.rows[3].valid, false);
});
