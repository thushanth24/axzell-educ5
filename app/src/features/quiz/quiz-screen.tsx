import { usePreventRemove, useRouter } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { type ScrollView, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, DemoNotice, Notice, Panel, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { errorMessage } from '@/features/grades/grade-screen';
import { useDailyAttempt } from '@/hooks/use-daily-attempt';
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

  return <ScreenContainer title={ta.gradeFour} subtitle={ta.grade(grade)} back={back}>
    {state.state === 'loading' ? <LoadingState /> : state.state === 'error'
      ? <ErrorState message={errorMessage(state.error)} retry={retry} />
      : state.attempt
        ? <EmptyState message={ta.completed} label={ta.viewResult} action={() => {
            if (state.attempt) router.replace(resultRoute(state.attempt));
          }} />
        : <EmptyState message={ta.unavailable} label={ta.retry} action={retry} />}
  </ScreenContainer>;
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
  const { quiz, index, answers } = attempt;
  const total = quiz.questions.length;
  const answered = Object.keys(answers).length;
  const question = quiz.questions[index];
  const disablePrevention = usePreventRemove(!leaving && (attempt.status === 'in-progress' || saving || submitting), ({ repeat }) => {
    if (!busy.current) setLeave(() => repeat);
  });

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
      if (updated.result) { showResult(updated); return; }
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
      setError(err instanceof QuizError && err.code === 'network'
        ? `${ta.submissionNetwork} ${ta.connection}` : errorMessage(err));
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

  return <>
    <ScreenContainer title={ta.gradeFour} subtitle={ta.grade(quiz.grade)} back={requestBack} scrollRef={scroll}
      footer={<QuizNavigation index={index} total={total} busy={saving || submitting} go={(position) => void save({ index: position })} />}>
      {quiz.demo && <DemoNotice />}
      <Panel>
        <View style={ui.wrap}>
          <AppText variant="label" color={colors.primaryDark} style={ui.grow}>{ta.answered}</AppText>
          <AppText variant="label" color={colors.primaryDark}>{answered} / {total}</AppText>
        </View>
        <ProgressBar value={answered} total={total} />
        <Button label={ta.questionList} icon="grid-outline" variant="secondary" onPress={() => open('navigator')} />
      </Panel>
      <QuestionCard question={question} number={index + 1} total={total} selected={answers[question.id]}
        choose={(optionId) => void save({ questionId: question.id, optionId })} />
      {saved && <AppText variant="small" color={colors.green} accessibilityLiveRegion="polite">{ta.saved}</AppText>}
      {error && modal !== 'submit' && <Notice alert>{error}</Notice>}
      <Button label={ta.finish} icon="flag-outline" onPress={() => open('submit')} disabled={saving} />
    </ScreenContainer>
    {modal === 'navigator' && <QuestionNavigator attempt={attempt} close={() => setModal(null)} select={(position) => {
      setModal(null);
      if (position !== index) void save({ index: position });
    }} />}
    {modal === 'submit' && <SubmitConfirmationModal unanswered={total - answered} busy={submitting} error={error}
      close={() => { setModal(null); setError(undefined); }} submit={() => void submit()} />}
    {leave && <Overlay title={ta.leaveTitle} close={() => setLeave(null)}>
      <AppText>{ta.leaveCopy}</AppText>
      <Button label={ta.keepPracticing} onPress={() => setLeave(null)} />
      <Button label={ta.leave} variant="secondary" onPress={() => { setLeave(null); leaveScreen(leave); }} />
    </Overlay>}
  </>;
}
