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
      <View pointerEvents="none" style={[styles.wave, { backgroundColor: theme.icon }]} />
      <View style={[styles.tile, { backgroundColor: theme.icon }]}>
        <Icon name={grade === 4 ? 'book-outline' : 'school-outline'} color={theme.ink} size={24} />
      </View>
      <View style={[styles.details, compact && ui.grow]}>
        <View style={ui.grow}>
          <AppText variant="heading" color={theme.ink}>{ta.grade(grade)}</AppText>
          <AppText variant="small" color={colors.text}>{ta.twenty}</AppText>
        </View>
        <View style={[styles.arrow, { backgroundColor: theme.icon }]}>
          <Icon name={selected ? 'checkmark' : 'arrow-forward'} color={theme.ink} size={17} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1, borderRadius: radius.card, borderWidth: 1, padding: 14,
    gap: 10, justifyContent: 'space-between', overflow: 'hidden',
  },
  compact: { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', minHeight: 72, flexDirection: 'row', alignItems: 'center' },
  details: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  wave: { position: 'absolute', right: -34, bottom: -56, width: 129, height: 82, borderRadius: 65, transform: [{ rotate: '-22deg' }] },
  arrow: { alignItems: 'center', justifyContent: 'center', width: 29, height: 29, borderRadius: radius.pill },
  tile: { width: 42, height: 42, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center' },
  selected: { borderColor: colors.primary },
  pressed: { opacity: 0.82 },
});
