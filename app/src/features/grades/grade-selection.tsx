import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GradeCard } from '@/components/ui/grade-card';
import { AppText } from '@/components/ui/primitives';
import { grades } from '@/constants/grades';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';

export function GradeSelection() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 360;

  return (
    <View style={styles.section}>
      <AppText accessibilityRole="header" variant="heading" color={colors.textStrong}>
        {ta.pickGrade}
      </AppText>
      <View style={[styles.cards, compact && styles.stacked]}>
        {grades.map((grade) => (
          <GradeCard
            key={grade}
            grade={grade}
            compact={compact}
            start={() => router.push({ pathname: '/grade/[grade]', params: { grade: String(grade) } })}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  cards: { flexDirection: 'row', gap: 11 },
  stacked: { flexDirection: 'column' },
});
