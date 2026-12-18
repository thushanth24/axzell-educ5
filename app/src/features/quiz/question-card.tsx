import { StyleSheet, View } from 'react-native';
import { AnswerOption } from '@/components/ui/answer-option';
import { AppText, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, space } from '@/constants/theme';
import type { Question } from '@/types/education';
import { QuestionImage } from './question-image';

export function QuestionCard({ question, selected, choose, busy }: {
  question: Question;
  selected?: string;
  choose: (optionId: string) => void;
  busy?: boolean;
}) {
  return (
    <View style={styles.card}>
      <AppText variant="question" color={colors.textStrong} accessibilityRole="header">
        {question.text}
      </AppText>
      <QuestionImage question={question} />
      <AppText variant="small" color={colors.muted}>{ta.choose}</AppText>
      <View accessibilityRole="radiogroup" accessibilityLabel={ta.choose} style={ui.stackSmall}>
        {question.options.map((option, position) => (
          <AnswerOption
            key={option.id}
            text={option.text}
            letter={ta.optionLetters[position]}
            selected={option.id === selected}
            disabled={busy}
            choose={() => choose(option.id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ card: { gap: space.md } });
