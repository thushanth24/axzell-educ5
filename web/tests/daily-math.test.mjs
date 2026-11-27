import assert from "node:assert/strict";
import test from "node:test";
import { createMathApi } from "../../shared/daily-math/api.ts";
import { createMathSession } from "../../shared/daily-math/session.ts";
import { draftImportSql, validateMathFiles } from "../supabase/import-mathematics.mjs";

function input(grade) {
  return {
    grade, language: "ta", days: Array.from({ length: 5 }, (_, dayIndex) => ({
      day: dayIndex + 1, questions: Array.from({ length: 25 }, (_, questionIndex) => ({
        id: "G" + grade + "-D" + (dayIndex + 1) + "-Q" + String(questionIndex + 1).padStart(2, "0"),
        number: questionIndex + 1, question: "2 × 3 = ?", options: ["1", "2", "6", "7"],
        correctOption: "C", answer: "6", marks: 4, difficulty: "hard",
        explanation: "2 × 3 = 6", topic: "×", sourcePages: [14],
      })),
    })),
  };
}

test("the importer preserves content and rejects incomplete sets and ambiguous choices", () => {
  const documents = [input(4), input(5)];
  const content = validateMathFiles(documents);
  assert.equal(content.sets.length, 10);
  assert.equal(content.questions.length, 250);
  assert.equal(content.questions[0].prompt, "2 × 3 = ?");
  assert.equal(content.questions[0].correct_option, 3);
  assert.match(draftImportSql(content), /insert into math_private\.questions/);

  documents[1].days[0].questions[0].options[0] = " 6 ";
  assert.throws(() => validateMathFiles(documents), /inconsistent answer key/);
  documents[0].days[0].questions.pop();
  assert.throws(() => validateMathFiles(documents), /requires 25 questions/);
});

test("each RPC is bound to the student's captured access token", async () => {
  let token;
  const api = createMathApi(() => ({
    auth: { getSession: async () => ({ error: null, data: { session: { user: { id: "A" }, access_token: "issued-token" } } }) },
    rpc: () => ({ setHeader: async (name, value) => {
      assert.equal(name, "Authorization");
      token = value;
      return { data: {}, error: null };
    } }),
  }));
  await assert.rejects(api.dashboard("B"), /session changed/);
  assert.equal(token, undefined);
  await api.dashboard("A");
  assert.equal(token, "Bearer issued-token");
});

test("unsynced choices survive a restart and submission waits for the restored draft", async () => {
  const records = new Map();
  const store = {
    read: async (key) => records.get(key) ?? {},
    write: async (key, changes) => { records.set(key, changes); },
  };
  const exercise = {
    id: "G4-D1", day: 1, date: "2026-12-01", answers: {}, revision: 0, submitted: false,
    questions: [{ id: "G4-D1-Q01", text: "2 + 2 = ?", options: ["2", "4", "5", "6"] }],
  };
  let offline = true;
  let submits = 0;
  const official = { id: exercise.id, marks: 4 };
  const api = {
    user: async () => "A",
    dashboard: async () => ({ grade: 4, date: exercise.date, exercise, history: [] }),
    save: async (student, id, answers) => {
      assert.equal(student, "A");
      assert.equal(id, exercise.id);
      if (offline) throw new Error("Offline");
      assert.equal(answers["G4-D1-Q01"], 2);
      return { status: "saved", answers, revision: 1 };
    },
    submit: async (student, id, revision) => {
      assert.deepEqual([student, id, revision], ["A", exercise.id, 1]);
      submits++;
      return { status: "submitted", result: official };
    },
  };
  const original = createMathSession(api, store);
  await original.start();
  original.open();
  original.choose(exercise.questions[0].id, 2);
  assert.equal(await original.sync(), false);
  assert.equal(await original.submit(), false);
  assert.equal(submits, 0);

  offline = false;
  const reopened = createMathSession(api, store);
  await reopened.start();
  reopened.open();
  const replies = await Promise.all([reopened.submit(), reopened.submit()]);
  assert.deepEqual(replies, [true, false]);
  assert.equal(submits, 1);
  assert.equal(reopened.snapshot().result.marks, 4);
  assert.deepEqual(reopened.snapshot().pending, {});
});
