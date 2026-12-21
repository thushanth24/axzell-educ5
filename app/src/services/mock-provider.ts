import type { AnswerStatus, GradeLevel, Quiz, QuizProvider, Solution, Submission, QuizResult } from '../types/education';
import { colomboDate, isQuizDate } from '../utils/date';
import { isQuiz, isQuizAnswers, QUESTION_COUNT, QuizError } from '../utils/validation';
import { mockContent } from './mock-content';

export function buildMockQuiz(grade: GradeLevel, quizDate: string) {
  const solutions: Record<string, Solution> = {};
  const questions = mockContent[grade].slice(0, QUESTION_COUNT).map(([text, choices, correct, explanation], index) => {
    const id = `${grade}-${index + 1}`;
    const options = choices.map((choice, position) => ({ id: `${id}-${position + 1}`, text: choice }));
    solutions[id] = { correctOptionId: options[correct].id, explanation, youtubeId: null };
    return { id, text, options, imageUrl: null, imageAlt: null };
  });
  const quiz: Quiz = { id: `demo-v2-${grade}-${quizDate}`, grade, quizDate, demo: true, questions };
  if (!isQuiz(quiz)) throw new QuizError('invalid');
  return { quiz, solutions };
}

function score(submission: Submission, quiz: Quiz, solutions: Record<string, Solution>): QuizResult {
  if (!isQuizAnswers(quiz, submission.answers)) throw new QuizError('invalid');
  const counts = { correct: 0, incorrect: 0, unanswered: 0 };
  const reviews = quiz.questions.map((question) => {
    const selectedOptionId = submission.answers[question.id] ?? null;
    const solution = solutions[question.id];
    const status: AnswerStatus = selectedOptionId === null ? 'unanswered'
      : selectedOptionId === solution.correctOptionId ? 'correct' : 'incorrect';
    counts[status]++;
    return { questionId: question.id, selectedOptionId, status, ...solution };
  });
  return { quizId: quiz.id, grade: quiz.grade, ...counts, percentage: Math.round((counts.correct * 100) / quiz.questions.length), reviews };
}

export function createMockProvider(now = () => new Date()): QuizProvider {
  return {
    async getDailyQuiz(grade) {
      return buildMockQuiz(grade, colomboDate(now())).quiz;
    },
    async listPastQuizzes(grade, before) {
      const today = colomboDate(now());
      return Array.from({ length: 6 }, (_, index) => {
        const quizDate = new Date(Date.parse(today) - (index + 1) * 86_400_000).toISOString().slice(0, 10);
        const { quiz } = buildMockQuiz(grade, quizDate);
        return { id: quiz.id, grade, quizDate, questionCount: quiz.questions.length };
      }).filter(quiz => !before || quiz.quizDate < before);
    },
    async getPastQuiz(grade, quizDate) {
      return isQuizDate(quizDate) && quizDate < colomboDate(now()) ? buildMockQuiz(grade, quizDate).quiz : null;
    },
    async submit(submission) {
      const { quiz, solutions } = buildMockQuiz(submission.grade, colomboDate(now()));
      if (quiz.id !== submission.quizId) throw new QuizError('unavailable');
      return score(submission, quiz, solutions);
    },
    async submitPast(submission) {
      const quizDate = submission.quizId.slice(-10);
      if (!isQuizDate(quizDate) || quizDate >= colomboDate(now())) throw new QuizError('unavailable');
      const { quiz, solutions } = buildMockQuiz(submission.grade, quizDate);
      if (quiz.id !== submission.quizId) throw new QuizError('unavailable');
      return score(submission, quiz, solutions);
    },
  };
}
