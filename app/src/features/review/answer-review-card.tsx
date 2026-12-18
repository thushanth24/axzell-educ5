import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon, Panel, ui } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import { QuestionImage } from '@/features/quiz/question-image';
import { answerStates } from '@/features/results/result-summary';
import { VideoExplanation } from '@/features/video/video-explanation';
import type { Question, ReviewedQuestion } from '@/types/education';

export const AnswerReviewCard = memo(function AnswerReviewCard({
  question,
  marked,
  number,
  total,
  watch,
}: {
  question: Question;
  marked: ReviewedQuestion;
  number: number;
  total: number;
  watch: (id: string) => void;
}) {
  const status = answerStates[marked.status];

  return (
    <Panel>
      <View style={styles.topRow}>
        <AppText variant="label" color={colors.primaryDark}>
          {ta.question(number, total)}
        </AppText>
        <View style={[styles.chip, { backgroundColor: status.tint, borderColor: status.border }]}>
          <Icon name={status.icon} size={15} color={status.color} />
          <AppText variant="small" color={status.color} style={styles.chipText}>
            {status.status}
          </AppText>
        </View>
      </View>

      <AppText variant="question" color={colors.textStrong} accessibilityRole="header">
        {question.text}
      </AppText>
      <QuestionImage question={question} />

      <View style={ui.stackSmall}>
        {question.options.map((option, index) => {
          const selected = option.id === marked.selectedOptionId;
          const correct = option.id === marked.correctOptionId;
          const highlight = correct ? answerStates.correct : selected ? answerStates.incorrect : null;
          return (
            <View
              key={option.id}
              style={[
                ui.row,
                styles.box,
                highlight && { backgroundColor: highlight.tint, borderColor: highlight.border },
              ]}
            >
              <View style={styles.letter}>
                <AppText variant="small" color={highlight?.color ?? colors.primaryDark}>
                  {ta.optionLetters[index]}
                </AppText>
              </View>
              <View style={ui.grow}>
                <AppText color={highlight?.color ?? colors.text}>{option.text}</AppText>
                {(selected || correct) ? (
                  <View style={ui.wrap}>
                    {selected ? (
                      <AppText variant="small" color={highlight?.color}>
                        {ta.yourAnswer}
                      </AppText>
                    ) : null}
                    {correct ? (
                      <View style={styles.correctBadge}>
                        <Icon name="checkmark" size={14} color={colors.green} />
                        <AppText variant="small" color={colors.green} style={styles.chipText}>
                          {ta.correctAnswer}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>

      <View style={[styles.explanation, ui.stackSmall]}>
        <View style={ui.row}>
          <Icon name="bulb-outline" size={18} color={colors.yellowText} />
          <AppText variant="label" color={colors.yellowText} style={ui.grow}>{ta.explanation}</AppText>
        </View>
        <AppText>{marked.explanation}</AppText>
      </View>
      <VideoExplanation id={marked.youtubeId} watch={watch} />
    </Panel>
  );
});

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.sm },
  chip: {
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.small,
    borderWidth: 1,
  },
  chipText: { flexShrink: 1, minWidth: 0 },
  box: {
    padding: space.sm,
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.input,
  },
  letter: {
    minWidth: 28,
    minHeight: 28,
    paddingHorizontal: space.xs,
    borderRadius: radius.small,
    backgroundColor: colors.input,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
  },
  correctBadge: { flexDirection: 'row', alignItems: 'center', gap: space.xs, maxWidth: '100%' },
  explanation: {
    padding: space.md,
    borderRadius: radius.control,
    backgroundColor: colors.yellow,
    borderStartWidth: 3,
    borderStartColor: colors.goldLine,
  },
});
