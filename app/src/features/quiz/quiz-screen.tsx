import { usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, StyleSheet, View, type ScrollView } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, DemoNotice, Icon, IconButton, Notice, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, contentWidth } from '@/constants/theme';
import { errorMessage } from '@/features/grades/grade-screen';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { quizProvider } from '@/services/quiz-provider';
import { attempts } from '@/storage/local-attempts';
import type { Attempt, AttemptChange, GradeLevel } from '@/types/education';
import { resultRoute, useBack } from '@/utils/routes';
import { QuizError } from '@/utils/validation';
import { QuestionCard } from './question-card';
import { QuestionNavigator, QuizNavigation, SubmitConfirmationModal } from './quiz-controls';

export function QuizScreen({ grade }: { grade: GradeLevel }) {
  const router = useRouter();
  const back = useBack();
  const { state, retry } = useDailyAttempt(grade);
  if (state.state === 'ready' && state.attempt && !state.attempt.result) {
    return <QuizRun key={state.attempt.quiz.id} initial={state.attempt} />;
  }

  return (
    <ScreenContainer title={ta.today} subtitle={ta.grade(grade)} back={back}>
      {state.state === 'loading' ? (
        <LoadingState />
      ) : state.state === 'error' ? (
        <ErrorState message={errorMessage(state.error)} retry={retry} />
      ) : state.attempt ? (
        <EmptyState
          message={ta.completed}
          label={ta.viewResult}
          action={() => {
            if (state.attempt) router.replace(resultRoute(state.attempt));
          }}
        />
      ) : (
        <EmptyState message={ta.unavailable} label={ta.retry} action={retry} />
      )}
    </ScreenContainer>
  );
}

function QuizRun({ initial }: { initial: Attempt }) {
  const router = useRouter();
  const back = useBack();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [attempt, setAttempt] = useState(initial);
  const [modal, setModal] = useState<'navigator' | 'submit' | null>(null);
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  const busy = useRef(false);
  const [fade] = useState(() => new Animated.Value(1));
  const [slide] = useState(() => new Animated.Value(0));
  const reduceMotion = useReduceMotion();
  const lastIndex = useRef(initial.index);
  const { quiz, index, answers } = attempt;
  const total = quiz.questions.length;
  const answered = Object.keys(answers).length;
  const question = quiz.questions[index];

  useEffect(() => {
    if (reduceMotion) {
      lastIndex.current = index;
      fade.setValue(1);
      slide.setValue(0);
      return;
    }
    if (lastIndex.current === index) return;
    const forward = index > lastIndex.current;
    lastIndex.current = index;
    fade.setValue(0.5);
    slide.setValue(forward ? 10 : -10);
    const useNativeDriver = Platform.OS !== 'web';
    const transition = Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 180, useNativeDriver }),
      Animated.timing(slide, { toValue: 0, duration: 180, useNativeDriver }),
    ]);
    transition.start();
    return () => transition.stop();
  }, [fade, index, reduceMotion, slide]);
  const disablePrevention = usePreventRemove(
    !leaving && (attempt.status === 'in-progress' || saving || submitting),
    ({ repeat }) => {
      if (!busy.current) setLeave(() => repeat);
    }
  );

  function requestBack() {
    if (busy.current) return;
    if (attempt.status === 'in-progress') setLeave(() => back);
    else back();
  }

  function leaveScreen(navigate: () => void) {
    setLeaving(true);
    disablePrevention();
    navigate();
  }

  function showResult(completed: Attempt) {
    leaveScreen(() => router.replace(resultRoute(completed)));
  }

  async function save(change: AttemptChange) {
    if (busy.current) return;
    busy.current = true;
    setSaving(true);
    setError(undefined);
    try {
      const updated = await attempts.update(quiz, change);
      if (updated.result) {
        showResult(updated);
        return;
      }
      setAttempt(updated);
      setSaved('questionId' in change);
      if ('index' in change) scroll.current?.scrollTo({ y: 0, animated: false });
    } catch (err) {
      setError(errorMessage(err));
      setSaved(false);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function submit() {
    if (busy.current) return;
    busy.current = true;
    setSubmitting(true);
    setError(undefined);
    try {
      showResult(await attempts.complete(quiz, (payload) => quizProvider().submit(payload)));
    } catch (err) {
      setError(
        err instanceof QuizError && err.code === 'network'
          ? `${ta.submissionNetwork} ${ta.connection}`
          : errorMessage(err)
      );
      setSubmitting(false);
    } finally {
      busy.current = false;
    }
  }

  function open(next: 'navigator' | 'submit') {
    if (busy.current) return;
    setModal(next);
    setError(undefined);
  }

  return (
    <>
      <ScreenContainer
        title={ta.question(index + 1, total)}
        subtitle={`${ta.grade(quiz.grade)} · ${answered} / ${total}`}
        back={requestBack}
        scrollRef={scroll}
        headerRight={
          <>
            <IconButton label={ta.questionList} icon="grid-outline" disabled={saving || submitting} onPress={() => open('navigator')} />
            <IconButton label={ta.finish} icon="flag-outline" tone="tint" disabled={saving || submitting} onPress={() => open('submit')} />
          </>
        }
        topBar={<View style={styles.progress}><ProgressBar value={answered} total={total} label={ta.answered} /></View>}
        footer={
          <QuizNavigation
            index={index}
            total={total}
            busy={saving || submitting}
            go={(position) => void save({ index: position })}
            finish={() => open('submit')}
          />
        }
      >
        <Animated.View style={{ opacity: fade, transform: [{ translateX: slide }] }}>
          <QuestionCard
            question={question}
            selected={answers[question.id]}
            choose={(optionId) => void save({ questionId: question.id, optionId })}
          />
        </Animated.View>
        {saved ? (
          <View style={styles.statusLine}>
            <Icon name="checkmark-circle" size={16} color={colors.green} />
            <AppText variant="small" color={colors.green} accessibilityLiveRegion="polite">
              {ta.saved}
            </AppText>
          </View>
        ) : null}
        {error && modal !== 'submit' ? <Notice alert>{error}</Notice> : null}
        {quiz.demo ? <DemoNotice /> : null}
      </ScreenContainer>

      {modal === 'navigator' ? (
        <QuestionNavigator
          attempt={attempt}
          close={() => setModal(null)}
          select={(position) => {
            setModal(null);
            if (position !== index) void save({ index: position });
          }}
        />
      ) : null}

      {modal === 'submit' ? (
        <SubmitConfirmationModal
          unanswered={total - answered}
          busy={submitting}
          error={error}
          close={() => {
            setModal(null);
            setError(undefined);
          }}
          submit={() => void submit()}
        />
      ) : null}

      {leave ? (
        <Overlay title={ta.leaveTitle} close={() => setLeave(null)}>
          <AppText>{ta.leaveCopy}</AppText>
          <View style={ui.stackSmall}>
            <Button label={ta.keepPracticing} onPress={() => setLeave(null)} />
            <Button
              label={ta.leave}
              variant="secondary"
              onPress={() => {
                setLeave(null);
                leaveScreen(leave);
              }}
            />
          </View>
        </Overlay>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  progress: { width: '100%', maxWidth: contentWidth, alignSelf: 'center', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.paper },
  statusLine: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
});
