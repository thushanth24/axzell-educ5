import type { GradeLevel } from "@/types/education";
import { ta } from "./tamil";

export const GRADE_OPTIONS = [4, 5] as const;

export function parseGrade(value: unknown): GradeLevel | null {
  if (value === 4 || value === "4") return 4;
  if (value === 5 || value === "5") return 5;
  return null;
}

export const gradePath = (grade: GradeLevel) => `/grade-${grade}`;
export const quizPath = (grade: GradeLevel) => `/quiz/${grade}`;
export const gradeDescription = (grade: GradeLevel) => grade === 4 ? ta.gradeFour : ta.gradeFive;
