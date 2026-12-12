import type { GradeLevel, Quiz, QuizProvider, Solution } from "../../types/education";
import { colomboDate } from "./date";
import { mockContent } from "./mock-content";
import { QUESTION_COUNT, QuizError, scoreQuiz, validateQuiz } from "./model";

export function mockQuiz(grade: GradeLevel, quizDate: string) {
  const id = `demo-v2-${grade}-${quizDate}`;
  const solutions: Record<string, Solution> = {};
  const questions = mockContent[grade].slice(0, QUESTION_COUNT).map(([text, choices, correct, explanation], index) => {
    const questionId = `${grade}-${index + 1}`;
    const options = choices.map((choice, position) => ({ id: `${questionId}-${position + 1}`, text: choice }));
    solutions[questionId] = { correctOptionId: options[correct].id, explanation, youtubeId: null };
    return { id: questionId, text, options, imageUrl: null, imageAlt: null };
  });
  const quiz: Quiz = { id, grade, quizDate, demo: true, questions };
  validateQuiz(quiz, solutions);
  return { quiz, solutions };
}

export function createMockProvider(now = () => new Date()): QuizProvider {
  return {
    async getDailyQuiz(grade) {
      return mockQuiz(grade, colomboDate(now())).quiz;
    },
    async submit(submission) {
      const { quiz, solutions } = mockQuiz(submission.grade, colomboDate(now()));
      if (quiz.id !== submission.quizId) throw new QuizError("unavailable");
      return scoreQuiz(quiz, solutions, submission);
    },
  };
}
