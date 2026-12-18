import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, size, space } from '@/constants/theme';
import { AppText, Icon, ui } from './primitives';

export function AnswerOption({ text, letter, selected, choose, disabled }: {
  text: string;
  letter: string;
  selected: boolean;
  choose: () => void;
  disabled?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      aria-checked={selected}
      accessibilityLabel={`${letter} · ${text}`}
      disabled={disabled}
      onPress={choose}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed, focused && styles.focus]}
    >
      <View style={[styles.letter, selected && styles.letterSelected]}>
        <AppText variant="label" color={selected ? colors.white : colors.primaryDark}>{letter}</AppText>
      </View>
      <AppText style={ui.grow} color={selected ? colors.primaryDark : colors.textStrong}>{text}</AppText>
      <Icon
        name={selected ? 'radio-button-on' : 'ellipse-outline'}
        size={size.icon}
        color={selected ? colors.primary : colors.muted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 64, paddingHorizontal: space.md, paddingVertical: space.sm, gap: space.md, alignItems: 'center',
    flexDirection: 'row', backgroundColor: colors.paper, borderWidth: 1,
    borderColor: colors.lineStrong, borderRadius: radius.control,
  },
  selected: { backgroundColor: colors.mint, borderColor: colors.primary, borderWidth: 2 },
  focus: { borderColor: colors.focus, borderWidth: 2 },
  pressed: { backgroundColor: colors.sage },
  letter: {
    minWidth: 32, minHeight: 32, paddingHorizontal: space.xs, justifyContent: 'center', alignItems: 'center',
    borderRadius: radius.small, backgroundColor: colors.input,
  },
  letterSelected: { backgroundColor: colors.primaryDark },
});
