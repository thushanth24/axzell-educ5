export type GradeLevel = 4 | 5;
export type QuizDate = string;
export type AnswerStatus = "correct" | "incorrect" | "unanswered";

export interface Option {
  id: string;
  text: string;
}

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
  quizDate: QuizDate;
  demo: boolean;
  questions: Question[];
}

export interface Solution {
  correctOptionId: string;
  explanation: string;
  youtubeId: string | null;
}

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

export interface Submission {
  attemptKey?: string;
  quizId: string;
  grade: GradeLevel;
  answers: Answers;
}

export interface QuizProvider {
  getDailyQuiz(grade: GradeLevel): Promise<Quiz | null>;
  submit(submission: Submission): Promise<QuizResult>;
}

export interface Attempt {
  attemptKey?: string;
  version: 1;
  quiz: Quiz;
  answers: Answers;
  index: number;
  result: QuizResult | null;
}

export interface AttemptStore {
  read(grade: GradeLevel, quizId: string): Attempt | null;
  completed(grade: GradeLevel): Attempt[];
  saveProgress(quiz: Quiz, changes: Partial<Pick<Attempt, "answers" | "index">>): Promise<Attempt>;
  complete(attempt: Attempt, submit: (submission: Submission) => Promise<QuizResult>): Promise<Attempt>;
}
