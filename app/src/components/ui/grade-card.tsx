import { Pressable, StyleSheet, View } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors, gradeColors, radius } from '@/constants/theme';
import type { GradeLevel } from '@/types/education';
import { AppText, Icon, ui } from './primitives';

export function GradeCard({ grade, start, compact, label, selected, disabled }: {
  grade: GradeLevel;
  start: () => void;
  compact: boolean;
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
        compact && styles.compact,
        selected && { backgroundColor: theme.tint },
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.tile, { backgroundColor: theme.icon }]}>
        <Icon name={grade === 4 ? 'book-outline' : 'school-outline'} color={theme.ink} size={24} />
      </View>
      <View style={[styles.details, compact && ui.grow]}>
        <View style={ui.grow}>
          <AppText variant="heading" color={colors.textStrong}>{ta.grade(grade)}</AppText>
          {selected == null ? <AppText variant="small" color={colors.muted}>{ta.twenty}</AppText> : null}
        </View>
        <View style={styles.arrow}>
          <Icon name={selected ? 'checkmark-circle' : 'chevron-forward'} color={selected ? colors.primary : colors.muted} size={18} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, borderRadius: radius.card, borderWidth: 1, borderColor: colors.line, padding: 15,
    gap: 12, justifyContent: 'space-between', backgroundColor: colors.paper,
  },
  compact: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minHeight: 72, flexDirection: 'row', alignItems: 'center' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  arrow: { alignItems: 'center', justifyContent: 'center', width: 22, height: 29 },
  tile: { width: 42, height: 42, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center' },
  selected: { borderColor: colors.primary },
  pressed: { opacity: 0.82 },
});
