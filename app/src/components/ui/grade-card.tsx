import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors, gradeColors, radius, size, space } from '@/constants/theme';
import type { GradeLevel } from '@/types/education';
import { AppText, Icon, ui } from './primitives';

export function GradeCard({ grade, start, label, selected, disabled }: {
  grade: GradeLevel;
  start: () => void;
  label: string;
  selected?: boolean;
  disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  const theme = gradeColors[grade];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      aria-pressed={selected}
      disabled={disabled}
      onPress={start}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.card,
        selected && styles.selected,
        pressed && styles.pressed,
        focused && styles.focus,
      ]}
    >
      <View style={[styles.tile, { backgroundColor: theme.icon }]}>
        <Icon name={grade === 4 ? 'book-outline' : 'school-outline'} color={theme.ink} />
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
    minHeight: 64, borderWidth: 2, borderColor: 'transparent', paddingHorizontal: space.lg, paddingVertical: space.md, flexDirection: 'row', alignItems: 'center', gap: space.md,
  },
  tile: { width: size.tile, height: size.tile, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center' },
  focus: { borderColor: colors.focus },
  selected: { backgroundColor: colors.sage },
  pressed: { backgroundColor: colors.input },
});
