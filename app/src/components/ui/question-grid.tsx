import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors, radius, size, space } from '@/constants/theme';
import { AppText, Icon } from './primitives';

export function QuestionGrid({ questions, current, label, select }: {
  questions: readonly { id: string; answered: boolean }[];
  current: number;
  label: (position: number, answered: boolean) => string;
  select: (position: number) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const itemWidth = width / fontScale > 360 ? '17%' : '22%';

  return (
    <View style={styles.grid}>
      {questions.map(({ id, answered }, index) => (
        <Pressable
          key={id}
          accessibilityRole="button"
          accessibilityState={{ selected: current === index }}
          accessibilityLabel={label(index, answered)}
          onPress={() => select(index)}
          style={({ pressed }) => [
            styles.number, { width: itemWidth }, answered && styles.answered,
            current === index && styles.current, pressed && styles.pressed,
          ]}
        >
          <AppText variant="label" color={answered ? colors.green : colors.primaryDark}>{index + 1}</AppText>
          {answered ? <Icon name="checkmark" size={12} color={colors.green} /> : null}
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
  answered: { backgroundColor: colors.mint, borderColor: colors.greenLine },
  current: { borderColor: colors.primary, borderWidth: 2 },
  pressed: { opacity: 0.78 },
});
