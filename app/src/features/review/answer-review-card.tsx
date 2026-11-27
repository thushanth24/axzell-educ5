import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon, Panel, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import { QuestionImage } from '@/features/quiz/question-image';
import { answerStates } from '@/features/results/result-summary';
import type { Question, ReviewedQuestion } from '@/types/education';
import { VideoExplanation } from '@/features/video/video-explanation';

export const AnswerReviewCard = memo(function AnswerReviewCard({ question, marked, number, total, watch }: {
  question: Question; marked: ReviewedQuestion; number: number; total: number; watch: (id: string) => void;
}) {
  const status = answerStates[marked.status];
  return <Panel>
    <AppText variant="label" color={colors.primaryDark}>{ta.question(number, total)}</AppText>
    <View style={[ui.row, styles.box, { backgroundColor: status.tint, borderColor: status.border }]}>
      <Icon name={status.icon} size={19} color={status.color} />
      <AppText variant="small" color={status.color} style={ui.grow}>{status.status}</AppText>
    </View>
    <AppText variant="heading" accessibilityRole="header">{question.text}</AppText>
    <QuestionImage question={question} />
    <View style={ui.stackSmall}>
      {question.options.map((option, index) => {
        const selected = option.id === marked.selectedOptionId;
        const correct = option.id === marked.correctOptionId;
        const highlight = correct ? answerStates.correct : selected ? answerStates.incorrect : null;
        return <View key={option.id} style={[ui.row, styles.box, highlight && { backgroundColor: highlight.tint, borderColor: highlight.border }]}>
          <AppText variant="label" color={colors.primaryDark}>{ta.optionLetters[index]}</AppText>
          <View style={ui.grow}>
            <AppText color={highlight?.color ?? colors.text}>{option.text}</AppText>
            {(selected || correct) && <View style={ui.wrap}>
              {selected && <AppText variant="small" color={highlight?.color}>{ta.yourAnswer}</AppText>}
              {correct && <View style={ui.row}><Icon name="checkmark" size={18} color={colors.green} />
                <AppText variant="small" color={colors.green}>{ta.correctAnswer}</AppText></View>}
            </View>}
          </View>
        </View>;
      })}
    </View>
    <View style={[styles.explanation, ui.stackSmall]}>
      <AppText variant="label" color={colors.primaryDark}>{ta.explanation}</AppText>
      <AppText>{marked.explanation}</AppText>
    </View>
    <VideoExplanation id={marked.youtubeId} watch={watch} />
  </Panel>;
});

const styles = StyleSheet.create({
  box: { padding: 8, borderRadius: radius.control, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.page },
  explanation: { padding: 10, borderRadius: radius.control, backgroundColor: colors.purple },
});
