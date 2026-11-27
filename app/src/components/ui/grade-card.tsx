import { Pressable, StyleSheet, View } from 'react-native';
import { gradeColors, radius } from '@/constants/theme';
import { ta } from '@/constants/tamil';
import type { GradeLevel } from '@/types/education';
import { AppText, Icon, ui } from './primitives';

export function GradeCard({ grade, start }: { grade: GradeLevel; start: () => void }) {
  const theme = gradeColors[grade];
  return <Pressable accessibilityRole="button" accessibilityLabel={`${ta.grade(grade)} · ${ta.start}`} onPress={start}
    style={({ pressed }) => [styles.card, { backgroundColor: theme.tint, borderColor: theme.accent }, pressed && styles.pressed]}>
    <View style={[ui.grow, ui.stackSmall]}>
      <View style={ui.row}>
        <Icon name={grade === 4 ? 'book-outline' : 'school-outline'} color={theme.ink} size={18} />
        <AppText variant="small" color={theme.ink} style={ui.grow}>{ta.twenty}</AppText>
      </View>
      <AppText variant="heading" color={theme.ink}>{grade === 4 ? ta.gradeFour : ta.gradeFive}</AppText>
      <View style={ui.row}>
        <AppText variant="small" color={theme.ink} style={styles.action}>{ta.start}</AppText>
        <Icon name="arrow-forward" color={theme.ink} size={16} />
      </View>
    </View>
    <View style={[styles.grade, { backgroundColor: theme.icon, borderColor: theme.accent }]}>
      <AppText variant="small" color={theme.ink}>{ta.gradeUnit}</AppText>
      <AppText variant="hero" color={theme.ink}>{grade}</AppText>
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  card: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 140,
    padding: 15, borderRadius: radius.card, borderWidth: 1,
  },
  grade: {
    minWidth: 66, minHeight: 84, paddingHorizontal: 7, paddingVertical: 7,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
    borderTopLeftRadius: 36, borderTopRightRadius: 36, borderBottomLeftRadius: 12, borderBottomRightRadius: 12,
  },
  action: { flexShrink: 1 },
  pressed: { opacity: .76 },
});
