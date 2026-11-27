import type { GradeLevel } from '../types/education';

export const grades = [4, 5] as const;
export function parseGrade(value: unknown): GradeLevel | null {
  if (value === '4' || value === 4) return 4;
  if (value === '5' || value === 5) return 5;
  return null;
}
