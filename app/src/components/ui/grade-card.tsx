import { Pressable, StyleSheet, View } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors, gradeColors, radius } from '@/constants/theme';
import type { GradeLevel } from '@/types/education';
import { AppText, Icon, ui } from './primitives';

export function GradeCard({ grade, start, label, selected, disabled }: {
  grade: GradeLevel;
  start: () => void;
  label: string;
  selected?: boolean;
  disabled?: boolean;
}) {
  const theme = gradeColors[grade];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      aria-pressed={selected}
      disabled={disabled}
      onPress={start}
      style={({ pressed }) => [
        styles.card,
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.tile, { backgroundColor: theme.icon }]}>
        <Icon name={grade === 4 ? 'book-outline' : 'school-outline'} color={theme.ink} size={24} />
      </View>
      <View style={ui.grow}>
        <AppText variant="label" color={colors.textStrong}>{ta.grade(grade)}</AppText>
        {selected == null ? <AppText variant="small" color={colors.muted}>{ta.twenty}</AppText> : null}
      </View>
      {selected == null || selected ? (
        <Icon name={selected ? 'checkmark' : 'chevron-forward'} color={selected ? colors.primary : colors.muted} size={18} />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12,
  },
  tile: { width: 36, height: 36, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.sage },
  pressed: { opacity: 0.65 },
});
