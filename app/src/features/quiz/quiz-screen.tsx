import { usePreventRemove, useRouter } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Animated, Platform, View, type ScrollView } from 'react-native';
import { ScreenContainer, screenStyles } from '@/components/layout/screen-container';
import { AdaptiveColumns } from '@/components/layout/adaptive-columns';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Icon, IconButton, Notice, Panel, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, motion, space } from '@/constants/theme';
import { errorMessage } from '@/features/grades/grade-screen';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { quizProvider } from '@/services/quiz-provider';
import { useProfileAttempts } from '@/hooks/use-profile-attempts';
import type { Attempt, AttemptChange, GradeLevel } from '@/types/education';
import { resultRoute, useBack } from '@/utils/routes';
import { colomboDate, formatQuizDate } from '@/utils/date';
import { QuizError } from '@/utils/validation';
import { QuestionCard } from './question-card';
import { QuestionNavigator, QuestionNavigatorContent, QuizNavigation, SubmitConfirmationModal } from './quiz-controls';

export function QuizScreen({ grade, date }: { grade: GradeLevel; date?: string }) {
  const router = useRouter();
  const back = useBack();
  const { state, retry } = useDailyAttempt(grade, date);
  if (state.state === 'ready' && state.attempt && !state.attempt.result) {
    return <QuizRun key={state.attempt.quiz.id} initial={state.attempt} />;
  }

  return (
    <ScreenContainer title={date ? ta.practiceTab : ta.today} subtitle={date ? `${ta.grade(grade)} · ${formatQuizDate(date)}` : ta.grade(grade)} back={back}>
      {state.state === 'loading' ? (
        <LoadingState />
      ) : state.state === 'error' ? (
        <ErrorState message={errorMessage(state.error)} retry={retry}
          offline={state.error instanceof QuizError && state.error.code === 'network'} />
      ) : state.attempt ? (
        <EmptyState
          message={ta.completed}
          label={ta.viewResult}
          action={() => {
            if (state.attempt) router.replace(resultRoute(state.attempt));
          }}
        />
      ) : (
        <EmptyState message={date && date < colomboDate() ? ta.pastQuizUnavailable : ta.unavailable} label={ta.retry} action={retry} />
      )}
    </ScreenContainer>
  );
}

function QuizRun({ initial }: { initial: Attempt }) {
  const { splitQuiz, short, readingWidth } = useResponsiveLayout();
  const attempts = useProfileAttempts();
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
    fade.setValue(0.76);
    slide.setValue(forward ? space.sm : -space.sm);
    const useNativeDriver = Platform.OS !== 'web';
    const transition = Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: motion.transition, useNativeDriver }),
      Animated.timing(slide, { toValue: 0, duration: motion.transition, useNativeDriver }),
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
    if (busy.current || !attempts) return;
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
      setError(err instanceof QuizError && err.code === 'pending' ? ta.submissionPending : errorMessage(err));
      setSaved(false);
    } finally {
      busy.current = false;
      setSaving(false);
    }
  }

  async function submit() {
    if (busy.current || !attempts) return;
    busy.current = true;
    setSubmitting(true);
    setError(undefined);
    try {
      showResult(await attempts.complete(quiz, (payload) => {
        const provider = quizProvider();
        return quiz.quizDate < colomboDate() ? provider.submitPast(payload) : provider.submit(payload);
      }));
    } catch (err) {
      const persisted = await attempts.read(quiz.grade, quiz.quizDate, quiz.id).catch(() => null);
      if (persisted?.result) {
        showResult(persisted);
        return;
      }
      if (persisted) setAttempt(persisted);
      setSaved(false);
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
        layout={splitQuiz ? 'workspace' : 'reading'}
        title={ta.question(index + 1, total)}
        subtitle={short ? undefined : quiz.quizDate < colomboDate() ? `${ta.grade(quiz.grade)} · ${formatQuizDate(quiz.quizDate)}` : ta.grade(quiz.grade)}
        back={requestBack}
        scrollRef={scroll}
        headerRight={
          <>
            <IconButton label={ta.questionList} icon="grid-outline" disabled={saving || submitting} onPress={() => open('navigator')} />
            {splitQuiz ? <Button label={ta.finish} icon="flag-outline" variant="secondary" disabled={saving || submitting}
              onPress={() => open('submit')} />
              : <IconButton label={ta.finish} icon="flag-outline" tone="tint" disabled={saving || submitting}
                onPress={() => open('submit')} />}
          </>
        }
        topBar={<View style={[screenStyles.toolbarProgress, ui.row, { backgroundColor: colors.sky, paddingTop: short ? space.xs : space.sm }]}>
          <View style={ui.grow}><ProgressBar value={answered} total={total} label={ta.answered} /></View>
          <AppText variant="small" color={colors.blue} accessibilityLabel={`${ta.answered} ${answered}/${total}`}>{readingWidth >= 340 ? ta.answered + ' ' : ''}{answered}/{total}</AppText>
        </View>}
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
        <AdaptiveColumns primary={<>
          <Animated.View style={{ opacity: fade, transform: [{ translateX: slide }] }}>
            {attempt.attemptKey && <Notice alert>{ta.submissionPending}</Notice>}
            <QuestionCard
              question={question}
              selected={answers[question.id]}
              busy={saving || submitting || !!attempt.attemptKey}
              choose={(optionId) => void save({ questionId: question.id, optionId })}
            />
          </Animated.View>
          {saved && <View style={ui.row}>
            <Icon name="checkmark-circle-outline" color={colors.green} size={18} />
            <AppText variant="small" color={colors.green} accessibilityLiveRegion="polite" style={ui.grow}>{ta.saved}</AppText>
          </View>}
          {error && modal !== 'submit' ? <Notice alert>{error}</Notice> : null}
        </>} secondary={splitQuiz ? (
          <Panel>
            <AppText variant="heading" accessibilityRole="header">{ta.questionList}</AppText>
            <QuestionNavigatorContent attempt={attempt} disabled={saving || submitting} select={(position) => {
              if (!saving && !submitting && position !== index) void save({ index: position });
            }} />
          </Panel>
        ) : null} />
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
          pending={!!attempt.attemptKey}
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
