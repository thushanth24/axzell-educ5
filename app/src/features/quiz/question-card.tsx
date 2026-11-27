import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, Icon, Panel, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import type { Option, Question } from '@/types/education';
import { QuestionImage } from './question-image';

export function AnswerOption({ option, position, selected, choose }: {
  option: Option; position: number; selected: boolean; choose: () => void;
}) {
  return <Pressable accessibilityRole="radio" aria-checked={selected}
    accessibilityLabel={`${ta.optionLetters[position]} · ${option.text}`} onPress={choose}
    style={({ pressed }) => [styles.option, selected && styles.selected, pressed && styles.pressed]}>
    <View style={styles.letter}><AppText variant="label" color={colors.primaryDark}>{ta.optionLetters[position]}</AppText></View>
    <AppText style={ui.grow}>{option.text}</AppText>
    <Icon name={selected ? 'radio-button-on' : 'radio-button-off'} size={20} color={selected ? colors.primary : colors.muted} />
  </Pressable>;
}

export function QuestionCard({ question, number, total, selected, choose }: {
  question: Question; number: number; total: number; selected?: string; choose: (optionId: string) => void;
}) {
  return <Panel>
    <AppText variant="label" color={colors.primaryDark} accessibilityLiveRegion="polite">{ta.question(number, total)}</AppText>
    <AppText variant="heading" accessibilityRole="header">{question.text}</AppText>
    <QuestionImage question={question} />
    <AppText variant="small" color={colors.muted}>{ta.choose}</AppText>
    <View style={ui.stackSmall}>{question.options.map((option, position) =>
      <AnswerOption key={option.id} option={option} position={position} selected={option.id === selected} choose={() => choose(option.id)} />)}</View>
  </Panel>;
}

const styles = StyleSheet.create({
  option: {
    minHeight: 54, padding: 8, gap: 9, alignItems: 'center', flexDirection: 'row',
    backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, borderRadius: radius.control,
  },
  selected: { backgroundColor: colors.sage, borderColor: colors.activeLine },
  pressed: { opacity: 0.76 },
  letter: { minWidth: 34, minHeight: 34, padding: 3, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: colors.sage },
});
