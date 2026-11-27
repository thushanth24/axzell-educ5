import type { GradeLevel } from '@/types/education';

export const showNativeGradePicker: (grade: GradeLevel, select: (next: GradeLevel) => void) => boolean = () => false;
