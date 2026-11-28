import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius } from '@/constants/theme';
import { AppText, Icon, ui } from './primitives';

export function AnswerOption({ text, letter, selected, choose, disabled }: {
  text: string;
  letter: string;
  selected: boolean;
  choose: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      aria-checked={selected}
      accessibilityLabel={`${letter} · ${text}`}
      disabled={disabled}
      onPress={choose}
      style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}
    >
      <View style={[styles.letter, selected && styles.letterSelected]}>
        <AppText variant="label" color={selected ? colors.white : colors.primaryDark}>{letter}</AppText>
      </View>
      <AppText style={ui.grow} color={selected ? colors.primaryDark : colors.textStrong}>{text}</AppText>
      <Icon
        name={selected ? 'checkmark-circle' : 'ellipse-outline'}
        size={21}
        color={selected ? colors.primary : colors.muted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: {
    minHeight: 55, paddingHorizontal: 11, paddingVertical: 8, gap: 11, alignItems: 'center',
    flexDirection: 'row', backgroundColor: colors.input, borderWidth: 1,
    borderColor: colors.lineStrong, borderRadius: radius.control,
  },
  selected: { backgroundColor: colors.mint, borderColor: colors.primary },
  pressed: { opacity: 0.8 },
  letter: {
    minWidth: 32, minHeight: 32, paddingHorizontal: 4, justifyContent: 'center', alignItems: 'center',
    borderRadius: 9, backgroundColor: colors.sage,
  },
  letterSelected: { backgroundColor: colors.primaryDark },
});
