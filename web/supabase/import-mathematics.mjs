import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";
import { pathToFileURL } from "node:url";

const normalized = (value) => typeof value === "string"
  ? value.normalize("NFC").trim().replace(/\s+/gu, " ")
  : "";

export function validateMathFiles(documents) {
  const sets = [];
  const questions = [];
  const ids = new Set();
  for (const [index, grade] of [4, 5].entries()) {
    const document = documents[index];
    if (document?.grade !== grade || document.language !== "ta" || document.days?.length !== 5) {
      throw new Error("Grade " + grade + " requires five Tamil sets");
    }
    for (const [dayIndex, set] of document.days.entries()) {
      const day = dayIndex + 1;
      const setId = "G" + grade + "-D" + day;
      if (set?.day !== day || !Array.isArray(set.questions) || set.questions.length !== 25) {
        throw new Error(setId + " requires 25 questions");
      }
      sets.push({ id: setId, grade, day_number: day });
      for (const [questionIndex, question] of set.questions.entries()) {
        const position = questionIndex + 1;
        const id = setId + "-Q" + String(position).padStart(2, "0");
        if (question?.id !== id || question.number !== position || ids.has(question.id)) {
          throw new Error(id + " has an invalid or duplicate ID");
        }
        ids.add(id);
        if (!normalized(question.question) || !normalized(question.explanation) || !normalized(question.topic) ||
            question.marks !== 4 || question.difficulty !== "hard" ||
            !Array.isArray(question.sourcePages) || !question.sourcePages.length ||
            question.sourcePages.some((page) => !Number.isInteger(page) || page <= 0)) {
          throw new Error(id + " has invalid question metadata");
        }
        const choices = Array.isArray(question.options) ? question.options.map(normalized) : [];
        const option = typeof question.correctOption === "string" && /^[A-D]$/.test(question.correctOption)
          ? "ABCD".indexOf(question.correctOption) + 1 : 0;
        if (choices.length !== 4 || choices.includes("") || new Set(choices).size !== 4 ||
            option === 0 || normalized(question.answer) !== choices[option - 1]) {
          throw new Error(id + " has invalid choices or an inconsistent answer key");
        }
        questions.push({
          id, set_id: setId, position, prompt: question.question, choices: question.options,
          correct_option: option, explanation: question.explanation,
          topic: question.topic, source_pages: question.sourcePages,
        });
      }
    }
  }
  return { sets, questions };
}

function jsonSql(value) {
  const hex = Buffer.from(JSON.stringify(value), "utf8").toString("hex");
  return "convert_from(decode('" + hex + "', 'hex'), 'UTF8')::jsonb";
}

export function draftImportSql({ sets, questions }) {
  return [
    "begin;",
    "lock table math_private.sets, math_private.questions in share row exclusive mode;",
    "create temporary table math_import_sets on commit drop as",
    "select * from jsonb_to_recordset(" + jsonSql(sets) + ") as s(id text, grade smallint, day_number smallint);",
    "create temporary table math_import_questions on commit drop as",
    "select * from jsonb_to_recordset(" + jsonSql(questions) + ") as q(id text, set_id text, position smallint, prompt text, choices text[], correct_option smallint, explanation text, topic text, source_pages integer[]);",
    "insert into math_private.sets (id, grade, day_number)",
    "select i.* from math_import_sets i where not exists (select 1 from math_private.sets s where s.id = i.id);",
    "insert into math_private.questions (id, set_id, position, prompt, choices, correct_option, explanation, topic, source_pages)",
    "select i.* from math_import_questions i where not exists (select 1 from math_private.questions q where q.id = i.id);",
    "do $verify_import$ begin",
    "  if exists (select * from math_import_sets except select id, grade, day_number from math_private.sets) or",
    "     exists (select * from math_import_questions except select * from math_private.questions) then",
    "    raise exception 'Existing mathematics content differs from the supplied files';",
    "  end if;",
    "end $verify_import$;",
    "commit;",
    "",
  ].join("\n");
}

async function main() {
  const [gradeFour, gradeFive, output, ...rest] = process.argv.slice(2);
  if (!gradeFour || !gradeFive || !output || rest.length) {
    throw new Error("Usage: node supabase/import-mathematics.mjs <grade-4.json> <grade-5.json> <private-output.sql>");
  }
  const texts = await Promise.all([gradeFour, gradeFive].map((path) => readFile(path, "utf8")));
  const content = validateMathFiles(texts.map((text) => JSON.parse(text.replace(/^\uFEFF/, ""))));
  await writeFile(output, draftImportSql(content), { flag: "wx", mode: 0o600 });
  console.log("Validated 10 draft sets and 250 questions. Wrote private import SQL.");
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
