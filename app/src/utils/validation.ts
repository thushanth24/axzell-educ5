import type { Answers, Quiz, QuizResult } from '../types/education';
import { isQuizDate } from './date';

export const QUESTION_COUNT = 20;
export const MIN_COMPATIBLE_QUESTION_COUNT = 5;
export const MAX_COMPATIBLE_QUESTION_COUNT = 50;
export const OPTION_COUNT = 4;
export const videoIdPattern = /^[A-Za-z0-9_-]{11}$/;
export const uuidPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export class QuizError extends Error {
  constructor(public readonly code: 'pending' | 'invalid' | 'unavailable' | 'storage' | 'configuration' | 'network') {
    super(code);
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
export const validId = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-zA-Z0-9-]{1,100}$/.test(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;

export function isQuiz(value: unknown): value is Quiz {
  if (!isRecord(value) || !validId(value.id) || (value.grade !== 4 && value.grade !== 5) ||
      !isQuizDate(value.quizDate) || typeof value.demo !== 'boolean' ||
      !Array.isArray(value.questions) ||
      value.questions.length < MIN_COMPATIBLE_QUESTION_COUNT ||
      value.questions.length > MAX_COMPATIBLE_QUESTION_COUNT) return false;
  const ids = new Set<string>();
  return value.questions.every((question: unknown) => {
    if (!isRecord(question) || !validId(question.id) || ids.has(question.id) || !text(question.text) ||
        !Array.isArray(question.options) || question.options.length !== OPTION_COUNT) return false;
    if (question.imageUrl !== null &&
      (typeof question.imageUrl !== 'string' || !/^https:\/\/[^\s]+$/.test(question.imageUrl) || !text(question.imageAlt))) return false;
    if (question.imageUrl === null && question.imageAlt !== null) return false;
    ids.add(question.id);
    const options = new Set<string>();
    const choices = new Set<string>();
    return question.options.every((option: unknown) => {
      if (!isRecord(option) || !validId(option.id) || !text(option.text) ||
          options.has(option.id) || choices.has(option.text.trim())) return false;
      options.add(option.id);
      choices.add(option.text.trim());
      return true;
    });
  });
}

export function isQuizAnswers(quiz: Quiz, value: unknown): value is Answers {
  return isRecord(value) && Object.entries(value).every(([id, option]) =>
    quiz.questions.some((question) => question.id === id && question.options.some((choice) => choice.id === option)));
}

export function isQuizResult(quiz: Quiz, answers: Answers, value: unknown): value is QuizResult {
  if (!isRecord(value) || value.quizId !== quiz.id || value.grade !== quiz.grade ||
      !Array.isArray(value.reviews) || value.reviews.length !== quiz.questions.length) return false;
  const reviews: unknown[] = value.reviews;
  const counts = { correct: 0, incorrect: 0, unanswered: 0 };
  const valid = quiz.questions.every((question, index) => {
    const item = reviews[index];
    if (!isRecord(item) || item.questionId !== question.id || !text(item.explanation) ||
        !question.options.some((option) => option.id === item.correctOptionId) ||
        (item.youtubeId !== null && (typeof item.youtubeId !== 'string' || !videoIdPattern.test(item.youtubeId)))) return false;
    const selected = Object.prototype.hasOwnProperty.call(answers, question.id) ? answers[question.id] : null;
    const status = selected === null ? 'unanswered' : selected === item.correctOptionId ? 'correct' : 'incorrect';
    counts[status]++;
    return item.status === status && item.selectedOptionId === selected;
  });
  return valid && value.correct === counts.correct && value.incorrect === counts.incorrect &&
    value.unanswered === counts.unanswered &&
    value.percentage === Math.round((counts.correct * 100) / quiz.questions.length);
}
