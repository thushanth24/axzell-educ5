import assert from "node:assert/strict";
import { test } from "node:test";
import attemptStore from "../build/tests/lib/quiz/attempt-store.js";
import dates from "../build/tests/lib/quiz/date.js";
import mock from "../build/tests/lib/quiz/mock-provider.js";
import model from "../build/tests/lib/quiz/model.js";

const { createAttemptStore, newAttempt } = attemptStore;
const { colomboDate, formatQuizDate, nextColomboMidnight } = dates;
const { createMockProvider, mockQuiz } = mock;
const { scoreQuiz, validateQuiz } = model;
const date = "2026-11-27";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, value); }
}

for (const grade of [4, 5]) {
  test(`grade ${grade}: 25 Tamil questions, 4 distinct choices, and one valid solution per question`, () => {
    const { quiz, solutions } = mockQuiz(grade, date);
    assert.equal(quiz.grade, grade);
    assert.equal(quiz.questions.length, 25);
    assert.equal(Object.keys(solutions).length, 25);
    for (const item of quiz.questions) {
      assert.match(item.text, /[\u0B80-\u0BFF]/u);
      assert.equal(item.options.length, 4);
      assert.equal(new Set(item.options.map((option) => option.text)).size, 4);
      assert.equal(item.options.filter((option) => option.id === solutions[item.id].correctOptionId).length, 1);
      assert.match(solutions[item.id].explanation, /[\u0B80-\u0BFF]/u);
      assert.equal(solutions[item.id].youtubeId, null);
    }
    assert.doesNotMatch(JSON.stringify(quiz), /"correctOptionId"|"explanation"|"youtubeId"/);
  });
}

test("quiz validation rejects incomplete, duplicated and invalid content", () => {
  const { quiz, solutions } = mockQuiz(4, date);
  const invalid = { code: "invalid" };
  assert.throws(() => validateQuiz({ ...quiz, questions: quiz.questions.slice(0, 4) }), invalid);
  assert.doesNotThrow(() => validateQuiz({ ...quiz, questions: quiz.questions.slice(0, 5) }));
  const [question, ...rest] = quiz.questions;
  assert.throws(() => validateQuiz({ ...quiz, questions: [rest[0], ...rest] }), invalid);
  assert.throws(() => validateQuiz({ ...quiz, questions: [{ ...question, options: question.options.slice(1) }, ...rest] }), invalid);
  assert.throws(() => validateQuiz(quiz, { ...solutions, [question.id]: { ...solutions[question.id], correctOptionId: "wrong-id" } }), invalid);
});

test("marking handles correct, wrong, and blank answers without exposing a solution before submission", async () => {
  const provider = createMockProvider(() => new Date(`${date}T10:00:00+05:30`));
  const quiz = await provider.getDailyQuiz(4);
  const { solutions } = mockQuiz(4, date);
  const [first, second] = quiz.questions;
  const correctOptionId = solutions[first.id].correctOptionId;
  assert.equal(first.options.find((option) => option.id === correctOptionId).text, "48");

  const chosenWrong = second.options.find((option) => option.id !== solutions[second.id].correctOptionId);
  const result = await provider.submit({ quizId: quiz.id, grade: quiz.grade, answers: { [first.id]: correctOptionId, [second.id]: chosenWrong.id } });
  assert.deepEqual([result.correct, result.incorrect, result.unanswered, result.percentage], [1, 1, 23, 4]);
  assert.equal(result.reviews.length, 25);
  assert.deepEqual(result.reviews.slice(0, 3).map((item) => item.status), ["correct", "incorrect", "unanswered"]);
  assert.equal(result.reviews[0].explanation, solutions[first.id].explanation);

  const all = Object.fromEntries(Object.entries(solutions).map(([id, solution]) => [id, solution.correctOptionId]));
  assert.equal((await provider.submit({ quizId: quiz.id, grade: 4, answers: all })).percentage, 100);
  assert.equal((await provider.submit({ quizId: quiz.id, grade: 4, answers: {} })).unanswered, 25);
  await assert.rejects(provider.submit({ quizId: quiz.id, grade: 4, answers: { [first.id]: second.options[0].id } }), { code: "invalid" });
  await assert.rejects(provider.submit({ quizId: quiz.id, grade: 4, answers: { "not-in-quiz": correctOptionId } }), { code: "invalid" });
  await assert.rejects(provider.submit({ quizId: quiz.id, grade: 5, answers: {} }), { code: "unavailable" });
});

test("the quiz date rolls over at Colombo midnight, including across years", async () => {
  const before = new Date("2026-12-31T18:29:59.999Z");
  const midnight = new Date("2026-12-31T18:30:00.000Z");
  assert.equal(colomboDate(before), "2026-12-31");
  assert.equal(colomboDate(midnight), "2027-01-01");
  assert.equal(nextColomboMidnight("2026-12-31"), midnight.getTime());
  assert.match(formatQuizDate("2027-01-01"), /January/u);

  let now = before;
  const provider = createMockProvider(() => now);
  const oldQuiz = await provider.getDailyQuiz(5);
  now = midnight;
  const newQuiz = await provider.getDailyQuiz(5);
  assert.notEqual(oldQuiz.id, newQuiz.id);
  await assert.rejects(provider.submit({ quizId: oldQuiz.id, grade: 5, answers: {} }), { code: "unavailable" });
});

test("local progress survives reload and each grade and quiz ID have independent attempts", async () => {
  const storage = new MemoryStorage();
  const { quiz } = mockQuiz(4, date);
  const first = quiz.questions[0];
  const second = quiz.questions[1];
  const store = createAttemptStore(storage);
  await store.saveProgress(quiz, { index: 3, answers: { [first.id]: first.options[0].id } });
  await store.saveProgress(quiz, { answers: { [second.id]: second.options[0].id, [first.id]: first.options[2].id } });
  const reloaded = createAttemptStore(storage);
  assert.equal(reloaded.read(4, quiz.id).index, 3);
  assert.equal(reloaded.read(4, quiz.id).answers[first.id], first.options[2].id);
  assert.equal(reloaded.read(4, quiz.id).answers[second.id], second.options[0].id);
  assert.equal(reloaded.read(5, quiz.id), null);
  assert.equal(reloaded.read(4, mockQuiz(4, "2026-11-28").quiz.id), null);
  assert.deepEqual(reloaded.completed(4), []);
});

test("a completed quiz is preserved, duplicate submissions are serialized, and failures can be retried", async () => {
  const storage = new MemoryStorage();
  const { quiz, solutions } = mockQuiz(5, date);
  const attempt = newAttempt(quiz);
  let queue = Promise.resolve();
  function lock(_key, task) {
    const job = queue.then(task);
    queue = job.catch(() => {});
    return job;
  }
  const store = createAttemptStore(storage, lock);
  await assert.rejects(store.complete(attempt, async () => { throw new Error("unavailable"); }), /unavailable/);
  assert.equal(store.read(5, quiz.id).result, null);

  let submissions = 0;
  const mark = async (payload) => { submissions++; return scoreQuiz(quiz, solutions, payload); };
  const [completed, duplicate] = await Promise.all([store.complete(attempt, mark), store.complete(attempt, mark)]);
  assert.equal(submissions, 1);
  assert.deepEqual(duplicate, completed);
  assert.deepEqual(await store.saveProgress(quiz, { index: 9 }), completed);
  assert.deepEqual(createAttemptStore(storage).completed(5), [completed]);
  assert.deepEqual(createAttemptStore(storage).completed(4), []);
});

test("storage failures can be surfaced without submitting answers", async () => {
  const storage = new MemoryStorage();
  storage.setItem = () => { throw new Error("Storage blocked"); };
  const { quiz } = mockQuiz(4, date);
  const store = createAttemptStore(storage);
  let sent = false;
  await assert.rejects(store.complete(newAttempt(quiz), async () => { sent = true; }), { code: "storage" });
  assert.equal(sent, false);
});
