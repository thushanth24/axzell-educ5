import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseGrade } from '@/constants/grades';
import type { GradeLevel } from '@/types/education';

const key = '@axzell/preferred-grade';

export async function readPreferredGrade(): Promise<GradeLevel | null> {
  return parseGrade(await AsyncStorage.getItem(key));
}

export function savePreferredGrade(grade: GradeLevel) {
  return AsyncStorage.setItem(key, String(grade));
}
