import { ActionSheetIOS } from 'react-native';
import { grades } from '@/constants/grades';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import type { GradeLevel } from '@/types/education';

export function showNativeGradePicker(grade: GradeLevel, select: (next: GradeLevel) => void) {
  ActionSheetIOS.showActionSheetWithOptions({
    title: ta.changeGrade,
    message: ta.grade(grade),
    options: [...grades.map(ta.grade), ta.close],
    cancelButtonIndex: grades.length,
    tintColor: colors.primaryDark,
    userInterfaceStyle: 'light',
  }, (index) => {
    const next = grades[index];
    if (next) select(next);
  });
  return true;
}
