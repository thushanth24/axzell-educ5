import type { Attempt, AttemptRepository, GradeLevel, Quiz } from '../types/education';
import { isQuiz, isQuizAnswers, isQuizResult, QuizError } from '../utils/validation';
import { isQuizDate } from '../utils/date';

export interface PersistentStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  getAllKeys(): Promise<readonly string[]>;
}

export const attemptKeyPrefix = 'arivuchittu:v1:';
const dayPrefix = (grade: GradeLevel, date: string) => `${attemptKeyPrefix}${grade}:${date}:`;
const address = (quiz: Quiz) => [quiz.grade, quiz.quizDate, quiz.id] as const;

function newAttemptKey() {
  // This key identifies an anonymous retry. It grants no permissions.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (kind) => {
    const digit = Math.floor(Math.random() * 16);
    return (kind === 'x' ? digit : (digit & 3) | 8).toString(16);
  });
}

function decode(raw: string | null): Attempt | null {
  if (!raw) return null;
  try {
    const attempt = JSON.parse(raw) as Attempt | null;
    if (!attempt || attempt.version !== 1 || !isQuiz(attempt.quiz) ||
        !isQuizAnswers(attempt.quiz, attempt.answers) || !Number.isInteger(attempt.index) ||
        attempt.index < 0 || attempt.index >= attempt.quiz.questions.length) return null;
    if (attempt.status === 'completed') {
      return isQuizResult(attempt.quiz, attempt.answers, attempt.result) ? attempt : null;
    }
    if (attempt.result !== null) return null;
    if (attempt.status === 'ready' && attempt.index === 0 && Object.keys(attempt.answers).length === 0) return attempt;
    if (attempt.status === 'in-progress') return attempt;
  } catch {
    return null;
  }
  return null;
}

async function io<T>(task: Promise<T>): Promise<T> {
  try {
    return await task;
  } catch {
    throw new QuizError('storage');
  }
}

export function createAttemptRepository(storage: PersistentStorage): AttemptRepository {
  // Keep only a lookup hint. Always re-read persisted answers and validate the address.
  let lastDay: Pick<Quiz, 'grade' | 'quizDate' | 'demo' | 'id'> | undefined;
  const submissions = new Map<string, Promise<Attempt>>();
  const queues = new Map<string, Promise<unknown>>();
  function exclusive<T>(quiz: Quiz, task: () => Promise<T>) {
    const key = dayPrefix(quiz.grade, quiz.quizDate) + quiz.id;
    const next = (queues.get(key) ?? Promise.resolve()).then(task, task);
    queues.set(key, next);
    const release = () => { if (queues.get(key) === next) queues.delete(key); };
    void next.then(release, release);
    return next;
  }

  async function read(grade: GradeLevel, date: string, id: string) {
    const attempt = decode(await io(storage.getItem(dayPrefix(grade, date) + id)));
    if (attempt?.quiz.grade !== grade || attempt.quiz.id !== id || attempt.quiz.quizDate !== date) return null;
    return attempt;
  }

  async function write(attempt: Attempt) {
    const [grade, date, id] = address(attempt.quiz);
    await io(storage.setItem(dayPrefix(grade, date) + id, JSON.stringify(attempt)));
    return attempt;
  }

  async function readOrCreate(quiz: Quiz): Promise<Attempt> {
    return await read(...address(quiz)) ?? {
      version: 1, quiz, answers: {}, index: 0, status: 'ready', result: null,
    };
  }

  return {
    read,
    async listBefore(grade, date, demo) {
      const prefix = `${attemptKeyPrefix}${grade}:`;
      const keys = (await io(storage.getAllKeys())).filter(key => key.startsWith(prefix));
      const candidates = await Promise.all(keys.map(async key => {
        const address = key.slice(prefix.length).split(':');
        const [quizDate, id] = address;
        if (address.length !== 2 || !isQuizDate(quizDate) || quizDate >= date || !id) return null;
        const attempt = await read(grade, quizDate, id);
        return attempt?.quiz.demo === demo ? attempt : null;
      }));
      return candidates.filter((attempt): attempt is Attempt => attempt !== null)
        .sort((a, b) => b.quiz.quizDate.localeCompare(a.quiz.quizDate));
    },
    async findDay(grade, date, demo) {
      const hint = lastDay;
      if (hint?.grade === grade && hint.quizDate === date && hint.demo === demo) {
        const attempt = await read(grade, date, hint.id);
        if (attempt?.quiz.demo === demo) return attempt;
      }
      const prefix = dayPrefix(grade, date);
      const keys = (await io(storage.getAllKeys())).filter((key) => key.startsWith(prefix));
      const candidates = await Promise.all(keys.map((key) => read(grade, date, key.slice(prefix.length))));
      const match = candidates.find((item) => item?.quiz.demo === demo);
      if (match) lastDay = { grade, quizDate: date, demo, id: match.quiz.id };
      return match ?? null;
    },
    cache(quiz) {
      return exclusive(quiz, async () => {
        const saved = await read(...address(quiz));
        return saved ?? write({ version: 1, quiz, answers: {}, index: 0, status: 'ready', result: null });
      });
    },
    update(quiz, change) {
      return exclusive(quiz, async () => {
        const attempt = await readOrCreate(quiz);
        if (attempt.status === 'completed') return attempt;
        if ('index' in change) {
          if (!Number.isInteger(change.index) || change.index < 0 || change.index >= quiz.questions.length) throw new QuizError('invalid');
          return write({ ...attempt, index: change.index, status: 'in-progress' });
        }
        if (!isQuizAnswers(quiz, { [change.questionId]: change.optionId })) throw new QuizError('invalid');
        // A lost acknowledgement may already represent a committed server result.
        if (attempt.attemptKey) {
          if (attempt.answers[change.questionId] === change.optionId) return attempt;
          throw new QuizError('pending');
        }
        return write({ ...attempt, answers: { ...attempt.answers, [change.questionId]: change.optionId }, status: 'in-progress' });
      });
    },
    complete(quiz, submit) {
      const key = dayPrefix(quiz.grade, quiz.quizDate) + quiz.id;
      const pending = submissions.get(key);
      if (pending) return pending;
      const request = exclusive<Attempt>(quiz, async () => {
        const attempt = await readOrCreate(quiz);
        if (attempt.status === 'completed') return attempt;
        const sending = attempt.attemptKey ? attempt : await write({
          ...attempt, attemptKey: newAttemptKey(), status: 'in-progress',
        });
        const result = await submit({ grade: quiz.grade, quizId: quiz.id, answers: { ...sending.answers }, attemptKey: sending.attemptKey });
        if (!isQuizResult(quiz, attempt.answers, result)) throw new QuizError('invalid');
        return write({ ...sending, result, status: 'completed' });
      });
      submissions.set(key, request);
      const release = () => { submissions.delete(key); };
      void request.then(release, release);
      return request;
    },
  };
}
