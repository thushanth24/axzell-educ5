import { View } from 'react-native';
import { AnswerOption } from '@/components/ui/answer-option';
import { AppText, Panel, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import type { Question } from '@/types/education';
import { QuestionImage } from './question-image';

export function QuestionCard({ question, selected, choose }: {
  question: Question;
  selected?: string;
  choose: (optionId: string) => void;
}) {
  return (
    <Panel>
      <AppText variant="heading" color={colors.textStrong} accessibilityRole="header">
        {question.text}
      </AppText>
      <QuestionImage question={question} />
      <AppText variant="small" color={colors.muted}>{ta.choose}</AppText>
      <View accessibilityRole="radiogroup" style={ui.stackSmall}>
        {question.options.map((option, position) => (
          <AnswerOption
            key={option.id}
            text={option.text}
            letter={ta.optionLetters[position]}
            selected={option.id === selected}
            choose={() => choose(option.id)}
          />
        ))}
      </View>
    </Panel>
  );
}
