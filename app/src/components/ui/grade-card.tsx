import { StyleSheet, View } from 'react-native';
import { colors, gradeColors, radius } from '@/constants/theme';
import { ta } from '@/constants/tamil';
import type { GradeLevel } from '@/types/education';
import { AppText, Button, Icon, Panel, ui } from './primitives';

export function GradeCard({ grade, start }: { grade: GradeLevel; start: () => void }) {
  const theme = gradeColors[grade];
  return <Panel style={{ borderTopColor: theme.accent, borderTopWidth: 4 }}>
    <View style={ui.row}>
      <View style={[styles.icon, { backgroundColor: theme.icon }]}>
        <Icon name={grade === 4 ? 'book-outline' : 'school-outline'} color={theme.ink} size={25} />
      </View>
      <View style={ui.grow}>
        <AppText variant="heading">{ta.grade(grade)}</AppText>
        <AppText variant="small" color={colors.muted}>{grade === 4 ? ta.gradeFour : ta.gradeFive}</AppText>
      </View>
    </View>
    <View style={ui.row}><Icon name="list-outline" color={theme.ink} size={17} /><AppText variant="small" color={colors.muted}>{ta.twenty}</AppText></View>
    <Button label={ta.start} accessibilityLabel={`${ta.grade(grade)} · ${ta.start}`} onPress={start}
      variant="secondary" style={{ backgroundColor: theme.tint, borderColor: theme.icon }} />
  </Panel>;
}

const styles = StyleSheet.create({
  icon: { width: 50, height: 50, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center' },
});
