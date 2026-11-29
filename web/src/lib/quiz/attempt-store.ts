import type { Attempt, AttemptStore, GradeLevel } from "../../types/education";
import { isAnswers, QuizError } from "./model";

export const ATTEMPT_PREFIX = "scholarship:attempt:v1:";

export const newAttempt = (quiz: Attempt["quiz"]): Attempt => ({
  version: 1, quiz, answers: {}, index: 0, result: null,
});

const keyFor = (grade: GradeLevel, quizId: string) => `${ATTEMPT_PREFIX}${grade}:${quizId}`;

type RunExclusive = <T>(key: string, task: () => Promise<T>) => Promise<T>;

export function createAttemptStore(
  storage: Storage,
  lock: RunExclusive = (_key, task) => task(),
  notify = () => {},
): AttemptStore {
  function read(grade: GradeLevel, quizId: string): Attempt | null {
    const raw = withStorage(() => storage.getItem(keyFor(grade, quizId)));
    if (!raw) return null;
    try {
      const attempt = JSON.parse(raw) as Attempt;
      if (attempt?.version === 1 && attempt.quiz?.grade === grade && attempt.quiz.id === quizId &&
          Array.isArray(attempt.quiz.questions) && isAnswers(attempt.answers) &&
          Number.isInteger(attempt.index) && attempt.index >= 0 && attempt.index < attempt.quiz.questions.length &&
          (attempt.result === null || (attempt.result?.quizId === quizId && attempt.result.grade === grade &&
            Array.isArray(attempt.result.reviews) && attempt.result.reviews.length === attempt.quiz.questions.length))) {
        return attempt;
      }
    } catch {
      return null;
    }
    return null;
  }

  function write(attempt: Attempt) {
    withStorage(() => storage.setItem(keyFor(attempt.quiz.grade, attempt.quiz.id), JSON.stringify(attempt)));
    notify();
    return attempt;
  }

  return {
    read,
    completed(grade) {
      const prefix = `${ATTEMPT_PREFIX}${grade}:`;
      return withStorage(() => Array.from({ length: storage.length }, (_, index) => storage.key(index)))
        .filter((key): key is string => key?.startsWith(prefix) ?? false)
        .map((key) => read(grade, key.slice(prefix.length)))
        .filter((attempt): attempt is Attempt => !!attempt?.result)
        .sort((a, b) => b.quiz.quizDate.localeCompare(a.quiz.quizDate));
    },
    saveProgress(quiz, changes) {
      const { grade, id } = quiz;
      return lock(keyFor(grade, id), async () => {
        const stored = read(grade, id) ?? newAttempt(quiz);
        if (stored.result) return stored;
        const answers = { ...stored.answers, ...changes.answers };
        const changed = Object.entries(changes.answers ?? {}).some(([id, option]) => stored.answers[id] !== option);
        return write({ ...stored, ...changes, answers, attemptKey: changed ? undefined : stored.attemptKey });
      });
    },
    complete(attempt, submit) {
      const { grade, id } = attempt.quiz;
      return lock(keyFor(grade, id), async () => {
        const stored = read(grade, id) ?? attempt;
        if (stored.result) return stored;

        const sending = write({ ...stored, attemptKey: stored.attemptKey ?? globalThis.crypto.randomUUID() });
        const result = await submit({ quizId: id, grade, answers: sending.answers, attemptKey: sending.attemptKey });
        if (result.quizId !== id || result.grade !== grade) throw new QuizError("invalid");
        // Recheck after the network call in browsers without Web Locks.
        const latest = read(grade, id);
        return latest?.result ? latest : write({ ...sending, result });
      });
    },
  };
}

function withStorage<T>(task: () => T) {
  try {
    return task();
  } catch {
    throw new QuizError("storage");
  }
}

export function browserAttemptStore() {
  return createAttemptStore(
    withStorage(() => window.localStorage),
    async (key, task) => navigator.locks ? navigator.locks.request(key, task) : task(),
    () => window.dispatchEvent(new Event("quiz-attempt-change")),
  );
}

export function subscribeToAttempts(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === null || event.key.startsWith(ATTEMPT_PREFIX)) listener();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener("quiz-attempt-change", listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("quiz-attempt-change", listener);
  };
}
