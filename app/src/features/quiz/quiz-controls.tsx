import { StyleSheet, View } from 'react-native';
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
  const { quiz, answers, index } = attempt;

  return (
    <Overlay title={ta.questionList} close={close} sheet>
      <QuestionGrid
        questions={quiz.questions.map(({ id }) => ({ id, answered: Boolean(answers[id]) }))}
        current={index}
        label={(position, answered) => `${ta.question(position + 1, quiz.questions.length)} · ${answered ? ta.answered : ta.unanswered}`}
        select={select}
      />
      <View style={ui.wrap}>
        <View style={ui.row}>
          <Icon name="checkmark-circle-outline" size={17} color={colors.green} />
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
    </Overlay>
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
  const isLast = index >= total - 1;

  return (
    <View style={styles.navRow}>
      <Button
        style={styles.prevBtn}
        label={ta.previous}
        variant="secondary"
        icon="chevron-back"
        disabled={index === 0 || busy}
        onPress={() => go(index - 1)}
      />
      {isLast ? (
        <Button
          style={styles.nextBtn}
          label={ta.finish}
          icon="flag-outline"
          disabled={busy}
          onPress={finish}
        />
      ) : (
        <Button
          style={styles.nextBtn}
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
  busy,
  error,
  close,
  submit,
}: {
  unanswered: number;
  busy: boolean;
  error?: string;
  close: () => void;
  submit: () => void;
}) {
  return (
    <Overlay title={ta.finish} close={close} dismissible={!busy}>
      <AppText>{ta.confirm}</AppText>
      {unanswered > 0 ? <Notice>{ta.remaining(unanswered)}</Notice> : null}
      {error ? <Notice alert>{error}</Notice> : null}
      <View style={ui.stackSmall}>
        <Button label={busy ? ta.sending : error ? ta.retry : ta.submit} onPress={submit} busy={busy} />
        <Button label={ta.keepPracticing} onPress={close} variant="secondary" disabled={busy} />
      </View>
    </Overlay>
  );
}

const styles = StyleSheet.create({
  navRow: { flexDirection: 'row', gap: space.sm },
  prevBtn: { flex: 1, minWidth: 0 },
  nextBtn: { flex: 1.35, minWidth: 0 },
});
