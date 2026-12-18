import { StyleSheet, View } from 'react-native';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Icon, Notice, ui } from '@/components/ui/primitives';
import { QuestionGrid } from '@/components/ui/question-grid';
import { ta } from '@/constants/tamil';
import { colors, space } from '@/constants/theme';
import type { Attempt } from '@/types/education';

export function QuestionNavigator({
  attempt,
  select,
  close,
}: {
  attempt: Attempt;
  select: (index: number) => void;
  close: () => void;
}) {
  return <Overlay title={ta.questionList} close={close} sheet>
    <QuestionNavigatorContent attempt={attempt} select={select} />
  </Overlay>;
}

export function QuestionNavigatorContent({ attempt, select, disabled }: { attempt: Attempt; select: (index: number) => void; disabled?: boolean }) {
  const { quiz, answers, index } = attempt;
  return (
    <View style={ui.stack}>
      <QuestionGrid
        questions={quiz.questions.map(({ id }) => ({ id, answered: Boolean(answers[id]) }))}
        current={index}
        label={(position, answered) => `${ta.question(position + 1, quiz.questions.length)} · ${answered ? ta.answered : ta.unanswered}`}
        select={select}
        disabled={disabled}
      />
      <View style={ui.wrap}>
        <View style={ui.row}>
          <Icon name="radio-button-on" size={17} color={colors.blue} />
          <AppText variant="small" color={colors.muted}>
            {ta.answered}
          </AppText>
        </View>
        <View style={ui.row}>
          <Icon name="ellipse-outline" size={15} color={colors.muted} />
          <AppText variant="small" color={colors.muted}>
            {ta.unanswered}
          </AppText>
        </View>
      </View>
    </View>
  );
}

export function QuizNavigation({
  index,
  total,
  go,
  finish,
  busy,
}: {
  index: number;
  total: number;
  go: (index: number) => void;
  finish: () => void;
  busy: boolean;
}) {
  const { stackQuizActions, short } = useResponsiveLayout();
  const stacked = stackQuizActions && !short;
  const isLast = index >= total - 1;

  return (
    <View style={[styles.navRow, stacked && styles.navStack]}>
      <Button
        style={[styles.prevBtn, stacked && styles.full]}
        label={ta.previous}
        variant="secondary"
        icon="chevron-back"
        disabled={index === 0 || busy}
        onPress={() => go(index - 1)}
      />
      {isLast ? (
        <Button
          style={[styles.nextBtn, stacked && styles.full]}
          label={ta.finish}
          icon="flag-outline"
          disabled={busy}
          onPress={finish}
        />
      ) : (
        <Button
          style={[styles.nextBtn, stacked && styles.full]}
          label={ta.next}
          icon="chevron-forward"
          iconPosition="end"
          disabled={busy}
          onPress={() => go(index + 1)}
        />
      )}
    </View>
  );
}

export function SubmitConfirmationModal({
  unanswered,
  pending,
  busy,
  error,
  close,
  submit,
}: {
  unanswered: number;
  pending: boolean;
  busy: boolean;
  error?: string;
  close: () => void;
  submit: () => void;
}) {
  return (
    <Overlay title={ta.finish} close={close} dismissible={!busy}>
      <AppText>{pending ? ta.submissionPending : ta.confirm}</AppText>
      {unanswered > 0 ? <Notice>{ta.remaining(unanswered)}</Notice> : null}
      {error ? <Notice alert>{error}</Notice> : null}
      <View style={ui.stackSmall}>
        <Button label={busy ? ta.sending : error || pending ? ta.retry : ta.submit} onPress={submit} busy={busy} />
        <Button label={pending ? ta.back : ta.keepPracticing} onPress={close} variant="secondary" disabled={busy} />
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  full: { flexBasis: 'auto', width: '100%' },
  navStack: { flexDirection: 'column' },
  navRow: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  prevBtn: { paddingHorizontal: space.sm, flexGrow: 1, flexShrink: 1, flexBasis: '38%', maxWidth: '100%' },
  nextBtn: { paddingHorizontal: space.sm, flexGrow: 1.35, flexShrink: 1, flexBasis: '38%', maxWidth: '100%' },
});
