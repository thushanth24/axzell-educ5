import { useRouter } from 'expo-router';
import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { GradeCard } from '@/components/ui/grade-card';
import { AppText } from '@/components/ui/primitives';
import { grades } from '@/constants/grades';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import type { GradeLevel } from '@/types/education';

export function GradeSelection({ selectGrade, selectedGrade, disabled, showHeading = true }: {
  selectGrade?: (grade: GradeLevel) => void;
  selectedGrade?: GradeLevel;
  disabled?: boolean;
  showHeading?: boolean;
}) {
  const router = useRouter();
  return (
    <View style={styles.section}>
      {showHeading && <AppText accessibilityRole="header" variant="heading" color={colors.textStrong}>{ta.pickGrade}</AppText>}
      <View style={styles.group}>
        {grades.map((grade, index) => (
          <Fragment key={grade}>
            {index > 0 ? <View style={styles.divider} /> : null}
            <GradeCard
              grade={grade}
              label={selectGrade ? ta.grade(grade) : `${ta.grade(grade)} · ${ta.start}`}
              selected={selectGrade ? selectedGrade === grade : undefined}
              disabled={disabled}
              start={() => selectGrade ? selectGrade(grade) : router.push({ pathname: '/grade/[grade]', params: { grade: String(grade) } })}
            />
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  group: {
    borderRadius: radius.card, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    backgroundColor: colors.paper, overflow: 'hidden',
  },
  divider: { height: StyleSheet.hairlineWidth, marginLeft: 62, backgroundColor: colors.line },
});
