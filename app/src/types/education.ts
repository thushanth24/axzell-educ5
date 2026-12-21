export type GradeLevel = 4 | 5;
export type AnswerStatus = 'correct' | 'incorrect' | 'unanswered';

export interface Option { id: string; text: string }
export interface Question {
  id: string;
  text: string;
  imageUrl: string | null;
  imageAlt: string | null;
  options: Option[];
}
export interface Quiz {
  id: string;
  grade: GradeLevel;
  quizDate: string;
  demo: boolean;
  questions: Question[];
}
export type QuizSummary = Pick<Quiz, 'id' | 'grade' | 'quizDate'> & { questionCount: number };
export interface Solution { correctOptionId: string; explanation: string; youtubeId: string | null }
export type Answers = Record<string, string>;
export interface ReviewedQuestion extends Solution {
  questionId: string;
  selectedOptionId: string | null;
  status: AnswerStatus;
}
export interface QuizResult {
  quizId: string;
  grade: GradeLevel;
  correct: number;
  incorrect: number;
  unanswered: number;
  percentage: number;
  reviews: ReviewedQuestion[];
}
export interface Submission { grade: GradeLevel; quizId: string; answers: Answers; attemptKey?: string }
export interface QuizProvider {
  getDailyQuiz(grade: GradeLevel): Promise<Quiz | null>;
  listPastQuizzes(grade: GradeLevel, before?: string): Promise<QuizSummary[]>;
  getPastQuiz(grade: GradeLevel, date: string): Promise<Quiz | null>;
  submit(submission: Submission): Promise<QuizResult>;
  submitPast(submission: Submission): Promise<QuizResult>;
}
export type AttemptStatus = 'ready' | 'in-progress' | 'completed';
export interface Attempt {
  attemptKey?: string;
  version: 1;
  quiz: Quiz;
  answers: Answers;
  index: number;
  status: AttemptStatus;
  result: QuizResult | null;
}
export type AttemptChange = { index: number } | { questionId: string; optionId: string };
export interface AttemptRepository {
  findDay(grade: GradeLevel, date: string, demo: boolean): Promise<Attempt | null>;
  listBefore(grade: GradeLevel, date: string, demo: boolean): Promise<Attempt[]>;
  read(grade: GradeLevel, date: string, id: string): Promise<Attempt | null>;
  cache(quiz: Quiz): Promise<Attempt>;
  update(quiz: Quiz, change: AttemptChange): Promise<Attempt>;
  complete(quiz: Quiz, submit: QuizProvider['submit']): Promise<Attempt>;
}
