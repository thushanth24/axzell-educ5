import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { grades } from '@/constants/grades';
import { ta } from '@/constants/tamil';
import { GradeCard } from '@/components/ui/grade-card';
import { AppText, ui } from '@/components/ui/primitives';

export function GradeSelection() {
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const columns = width / fontScale >= 620;
  return <View style={ui.stack}>
    <AppText accessibilityRole="header" variant="heading">{ta.pickGrade}</AppText>
    <View style={[ui.stack, columns && styles.columns]}>
      {grades.map((grade) => <View key={grade} style={columns ? ui.grow : undefined}>
        <GradeCard grade={grade} start={() => router.push({ pathname: '/grade/[grade]', params: { grade: String(grade) } })} />
      </View>)}
    </View>
  </View>;
}

const styles = StyleSheet.create({ columns: { flexDirection: 'row' } });
