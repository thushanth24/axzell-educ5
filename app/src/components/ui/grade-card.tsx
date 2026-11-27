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
        { backgroundColor: theme.tint, borderColor: theme.accent },
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.top, compact && styles.compactTop]}>
        <View style={[styles.tile, { backgroundColor: theme.icon }]}>
          <Icon name={grade === 4 ? 'book-outline' : 'school-outline'} color={theme.ink} size={22} />
        </View>
        {!compact && <Icon name={selected ? 'checkmark-circle' : 'arrow-forward'} color={theme.ink} size={18} />}
      </View>
      <View style={compact ? ui.grow : undefined}>
        <AppText variant="heading" color={theme.ink}>{ta.grade(grade)}</AppText>
        <AppText variant="small" color={colors.text}>{ta.twenty}</AppText>
      </View>
      {compact && <Icon name={selected ? 'checkmark-circle' : 'arrow-forward'} color={theme.ink} size={18} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, borderRadius: radius.card, borderWidth: 1, padding: 14,
    gap: 10, justifyContent: 'space-between',
  },
  compact: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minHeight: 72, flexDirection: 'row', alignItems: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  compactTop: { flexShrink: 0 },
  tile: { width: 42, height: 42, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center' },
  selected: { borderColor: colors.primary },
  pressed: { opacity: 0.82 },
});
