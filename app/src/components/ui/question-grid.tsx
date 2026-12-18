import { Pressable, StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { colors, radius, size, space } from '@/constants/theme';
import { AppText, Icon } from './primitives';

export function QuestionGrid({ questions, current, label, select, disabled }: {
  questions: readonly { id: string; answered: boolean }[];
  current: number;
  label: (position: number, answered: boolean) => string;
  select: (position: number) => void;
  disabled?: boolean;
}) {
  const { fontScale } = useResponsiveLayout();
  const [width, setWidth] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const minimum = Math.max(size.touch, 56 * fontScale);
  const columns = Math.max(1, Math.floor((width + space.sm) / (minimum + space.sm)));
  const itemWidth = width ? Math.floor((width - space.sm * (columns - 1)) / columns) : minimum;

  return (
    <View style={styles.grid} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      {questions.map(({ id, answered }, index) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityState={{ selected: current === index, disabled }}
          disabled={disabled}
          accessibilityLabel={label(index, answered)}
          onPress={() => select(index)}
          onFocus={() => setFocused(index)}
          onBlur={() => setFocused(null)}
          style={({ pressed }) => [
            styles.number, { width: itemWidth }, answered && styles.answered,
            current === index && styles.current, focused === index && styles.focus, pressed && styles.pressed,
          ]}
        >
          <AppText variant="label" color={current === index ? colors.white : answered ? colors.blue : colors.primaryDark}>{index + 1}</AppText>
          {answered ? <Icon name="ellipse" size={12} color={current === index ? colors.white : colors.blue} /> : null}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', justifyContent: 'flex-start' },
  number: {
    minWidth: size.touch, minHeight: size.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs,
    backgroundColor: colors.page, borderRadius: radius.control, borderWidth: 1, borderColor: colors.lineStrong,
  },
  answered: { backgroundColor: colors.sky, borderColor: colors.blueLine },
  current: { backgroundColor: colors.primary, borderColor: colors.primary },
  focus: { borderColor: colors.focus, borderWidth: 2 },
  pressed: { opacity: 0.78 },
});
