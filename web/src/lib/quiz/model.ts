import type { Answers, AnswerStatus, Quiz, QuizResult, Solution, Submission } from "../../types/education";

export const QUESTION_COUNT = 25;
export const MIN_COMPATIBLE_QUESTION_COUNT = 5;
export const MAX_COMPATIBLE_QUESTION_COUNT = 50;
export const OPTION_COUNT = 4;

export class QuizError extends Error {
  constructor(public readonly code: "invalid" | "unavailable" | "storage") {
    super(code);
  }
}

export function validateQuiz(quiz: Quiz, solutions?: Record<string, Solution>) {
  if (quiz.questions.length < MIN_COMPATIBLE_QUESTION_COUNT ||
      quiz.questions.length > MAX_COMPATIBLE_QUESTION_COUNT ||
      new Set(quiz.questions.map((question) => question.id)).size !== quiz.questions.length) {
    throw new QuizError("invalid");
  }

  for (const question of quiz.questions) {
    if (!question.id || !question.text.trim() || question.options.length !== OPTION_COUNT ||
        new Set(question.options.map((option) => option.id)).size !== OPTION_COUNT ||
        new Set(question.options.map((option) => option.text.trim())).size !== OPTION_COUNT ||
        question.options.some((option) => !option.id || !option.text.trim())) {
      throw new QuizError("invalid");
    }

    if (solutions) {
      const solution = solutions[question.id];
      if (!solution?.explanation.trim() || !question.options.some((option) => option.id === solution.correctOptionId)) {
        throw new QuizError("invalid");
      }
    }
  }
}

export function isAnswers(value: unknown): value is Answers {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.entries(value).length <= MAX_COMPATIBLE_QUESTION_COUNT &&
    Object.entries(value).every(([key, option]) =>
      /^[a-zA-Z0-9-]{1,100}$/.test(key) && typeof option === "string" && /^[a-zA-Z0-9-]{1,100}$/.test(option));
}

export function scoreQuiz(quiz: Quiz, solutions: Record<string, Solution>, submission: Submission): QuizResult {
  validateQuiz(quiz, solutions);
  if (submission.quizId !== quiz.id || submission.grade !== quiz.grade || !isAnswers(submission.answers)) {
    throw new QuizError("invalid");
  }

  const questions = new Map(quiz.questions.map((question) => [question.id, question]));
  for (const [questionId, optionId] of Object.entries(submission.answers)) {
    if (!questions.get(questionId)?.options.some((option) => option.id === optionId)) {
      throw new QuizError("invalid");
    }
  }

  const counts = { correct: 0, incorrect: 0, unanswered: 0 };
  const reviews = quiz.questions.map((question) => {
    const selectedOptionId = Object.hasOwn(submission.answers, question.id) ? submission.answers[question.id] : null;
    const solution = solutions[question.id];
    const status: AnswerStatus = selectedOptionId === null ? "unanswered"
      : selectedOptionId === solution.correctOptionId ? "correct" : "incorrect";
    counts[status]++;
    return { questionId: question.id, selectedOptionId, status, ...solution };
  });

  return {
    quizId: quiz.id, grade: quiz.grade, ...counts,
    percentage: Math.round(counts.correct * 100 / quiz.questions.length), reviews,
  };
}
