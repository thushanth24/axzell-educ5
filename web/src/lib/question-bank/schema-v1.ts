export const QUESTION_IMPORT_SCHEMA_VERSION = 1 as const;

export type ZeroBasedOptionIndex = 0 | 1 | 2 | 3;
export type OneBasedOptionPosition = 1 | 2 | 3 | 4;

export function zeroBasedToOneBasedIndex(index: number): OneBasedOptionPosition | null {
  if (!Number.isInteger(index) || index < 0 || index > 3) return null;
  return (index + 1) as OneBasedOptionPosition;
}

export function oneBasedToZeroBasedIndex(position: number): ZeroBasedOptionIndex | null {
  if (!Number.isInteger(position) || position < 1 || position > 4) return null;
  return (position - 1) as ZeroBasedOptionIndex;
}

function parseBoundedInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw || !/^\d+$/.test(raw.trim())) return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isSafeInteger(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

function parseBoundedThreshold(raw: string | undefined, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(0.95, Math.max(0.25, Math.round(parsed * 100) / 100));
}

export function getImportLimits() {
  return {
    maxBytes: parseBoundedInt(process.env.QUESTION_IMPORT_MAX_BYTES, 2 * 1024 * 1024, 16 * 1024, 3 * 1024 * 1024),
    maxRows: parseBoundedInt(process.env.QUESTION_IMPORT_MAX_ROWS, 500, 1, 2000),
    chunkSize: parseBoundedInt(process.env.QUESTION_IMPORT_CHUNK_SIZE, 100, 10, 250),
    defaultThreshold: parseBoundedThreshold(process.env.QUESTION_IMPORT_SIMILARITY_THRESHOLD, 0.45),
  };
}

export const questionImportJsonSchemaV1 = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "https://axzell.edu.lk/schemas/question-import-v1.json",
  title: "Axzell Scholarship Question Bank Import Schema v1",
  type: "object",
  additionalProperties: false,
  required: ["schemaVersion", "questions"],
  properties: {
    schemaVersion: {
      type: "integer",
      const: 1,
      description: "Must be 1 for this schema version.",
    },
    questions: {
      type: "array",
      minItems: 1,
      items: {
        type: "object",
        required: [
          "grade",
          "language",
          "category",
          "topic",
          "difficulty",
          "question",
          "options",
          "correctAnswerIndex",
          "explanation",
        ],
        properties: {
          id: { type: ["string", "null"], format: "uuid" },
          version: { type: ["integer", "null"], minimum: 1 },
          grade: { type: "integer", enum: [4, 5] },
          language: { type: "string", const: "ta" },
          category: { type: ["string", "null"], pattern: "^[a-z0-9]+(-[a-z0-9]+)*$", maxLength: 64 },
          topic: { type: ["string", "null"], pattern: "^[a-z0-9]+(-[a-z0-9]+)*$", maxLength: 64 },
          subtopic: { type: ["string", "null"], pattern: "^[a-z0-9]+(-[a-z0-9]+)*$", maxLength: 64 },
          difficulty: { type: "string", enum: ["easy", "medium", "hard"] },
          question: { type: "string", minLength: 1, maxLength: 1600 },
          options: {
            type: "array",
            minItems: 4,
            maxItems: 4,
            items: { type: "string", minLength: 1, maxLength: 300 },
          },
          correctAnswerIndex: {
            type: "integer",
            minimum: 0,
            maximum: 3,
            description: "Zero-based index (0..3) into the options array.",
          },
          explanation: { type: "string", minLength: 1, maxLength: 2000 },
          imageUrl: { type: ["string", "null"], format: "uri", pattern: "^https://", maxLength: 1000 },
          imageAlt: { type: ["string", "null"], maxLength: 300 },
          youtubeId: { type: ["string", "null"], pattern: "^[A-Za-z0-9_-]{11}$" },
          sourceType: { type: ["string", "null"], enum: ["manual", "imported", "generated", "legacy", null] },
          sourceReference: { type: ["string", "null"], maxLength: 500 },
          sourcePermission: { type: ["string", "null"], maxLength: 500 },
          templateId: { type: ["string", "null"], maxLength: 120 },
          templateVersion: { type: ["integer", "null"], minimum: 1 },
          seed: { type: ["string", "null"], maxLength: 200 },
          parameters: { type: ["object", "null"] },
          status: { type: ["string", "null"] },
        },
      },
    },
  },
} as const;

export const sampleImportPayloadV1 = {
  schemaVersion: 1,
  questions: [
    {
      grade: 4,
      language: "ta",
      category: "mathematics",
      topic: "arithmetic",
      subtopic: null,
      difficulty: "easy",
      question: "ஒரு கூடையில் 24 மாம்பழங்களும் மற்றொரு கூடையில் 18 மாம்பழங்களும் உள்ளன. மொத்த மாம்பழங்கள் எத்தனை?",
      options: ["32", "42", "44", "52"],
      correctAnswerIndex: 1,
      explanation: "24 + 18 = 42. எனவே இரண்டு கூடைகளிலும் மொத்தம் 42 மாம்பழங்கள் உள்ளன.",
      imageUrl: null,
      imageAlt: null,
      youtubeId: null,
      sourceReference: "Sample Grade 4 Arithmetic Set",
      sourcePermission: "Axzell Academy Internal",
    },
    {
      grade: 5,
      language: "ta",
      category: "logical-reasoning",
      topic: "patterns",
      subtopic: null,
      difficulty: "medium",
      question: "பின்வரும் எண் தொடரில் அடுத்து வரும் எண் எது? 3, 6, 12, 24, ___",
      options: ["36", "42", "48", "54"],
      correctAnswerIndex: 2,
      explanation: "ஒவ்வொரு எண்ணும் முந்தைய எண்ணை 2 ஆல் பெருக்கக் கிடைக்கிறது. 24 × 2 = 48.",
      imageUrl: null,
      imageAlt: null,
      youtubeId: null,
      sourceReference: "Sample Grade 5 Patterns Set",
      sourcePermission: "Axzell Academy Internal",
    },
  ],
} as const;
