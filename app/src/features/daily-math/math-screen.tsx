import { useEffect, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react';
import { AppState, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { SectionBanner } from '@/components/layout/section-banner';
import { AppText, Button, Icon, Notice, Panel, ui } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { colors, font, radius } from '@/constants/theme';
import type { Result } from '@math/session';
import { math } from '@math/tamil';
import { newMathSession } from './math-client';

export function MathScreen() {
  const [session] = useState(newMathSession);
  const state = useSyncExternalStore(session.subscribe, session.snapshot, session.snapshot);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirming, setConfirming] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    void session.start();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void session.sync();
    });
    return () => subscription.remove();
  }, [session]);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [state.screen, state.index]);

  const dashboard = state.dashboard;
  const exercise = dashboard?.exercise;
  const answers = { ...exercise?.answers, ...state.pending };
  const answered = Object.keys(answers).length;
  const question = exercise?.questions[state.index];

  return <ScreenContainer tab title={math.title} scrollRef={scroll} keyboardShouldPersistTaps="handled">
    {state.issue && <Notice alert>{math.issues[state.issue]}</Notice>}
    {state.issue === 'save' && <Button label={math.retry} variant="secondary"
      disabled={state.busy || state.syncing} onPress={() => void session.sync()} />}
    {state.screen === 'loading' && <Panel>
      {state.issue ? <Button label={math.retry} variant="secondary" onPress={() => void session.start()} />
        : <AppText accessibilityLiveRegion="polite">{math.loading}</AppText>}
    </Panel>}
    {state.screen === 'sign-in' && <>
      <SectionBanner title={math.title} intro={math.intro} icon="calculator-outline" />
      <Panel>
        <AppText accessibilityRole="header" variant="heading">{math.signIn}</AppText>
        <AppText color={colors.muted}>{math.accountHint}</AppText>
        <View style={ui.stackSmall}>
          <AppText variant="label">{math.email}</AppText>
          <TextInput accessibilityLabel={math.email} style={styles.input} value={email} onChangeText={setEmail}
            autoComplete="email" keyboardType="email-address" autoCorrect={false} autoCapitalize="none" />
        </View>
        <View style={ui.stackSmall}>
          <AppText variant="label">{math.password}</AppText>
          <TextInput accessibilityLabel={math.password} style={styles.input} value={password} onChangeText={setPassword}
            autoComplete="current-password" secureTextEntry />
        </View>
        <Button label={math.signIn} busy={state.busy} disabled={!email.trim() || !password} onPress={async () => {
          await session.signIn(email, password);
          if (session.snapshot().screen !== 'sign-in') setPassword('');
        }} />
      </Panel>
    </>}
    {state.screen === 'dashboard' && dashboard && <>
      <Panel>
        <View style={styles.row}>
          <AppText accessibilityRole="header" variant="heading">{dashboard.grade ? math.grade(dashboard.grade) : math.today}</AppText>
          <Button label={math.signOut} variant="secondary" disabled={state.busy} onPress={() => void session.signOut()} />
        </View>
        {!dashboard.grade ? <AppText>{math.noGrade}</AppText> : !exercise ? <>
          <AppText>{math.noExercise}</AppText>
          <Button label={math.retry} variant="secondary" onPress={() => void session.start()} />
        </> : <>
          <AppText>{math.day(exercise.day)} · {exercise.date}</AppText>
          <Button label={exercise.submitted ? math.review : answered ? math.resume : math.begin}
            disabled={state.busy} onPress={() => {
              if (exercise.submitted) void session.review(exercise.id);
              else { setConfirming(false); session.open(); }
            }} />
        </>}
      </Panel>
      <Panel>
        <AppText accessibilityRole="header" variant="heading">{math.history}</AppText>
        {!dashboard.history.length && <AppText>{math.noHistory}</AppText>}
        {dashboard.history.map((item) => <View key={item.id} style={[styles.row, styles.history]}>
          <View style={ui.grow}>
            <AppText variant="label">{math.grade(item.grade)} · {math.day(item.day)}</AppText>
            <AppText variant="small">{item.date} · {math.marks(item.marks)}</AppText>
            <AppText variant="small" color={colors.muted}>{math.correct} {item.correct} · {math.incorrect} {item.incorrect}</AppText>
          </View>
          <Button label={math.review} variant="secondary" disabled={state.busy} onPress={() => void session.review(item.id)} />
        </View>)}
      </Panel>
    </>}
    {state.screen === 'exercise' && exercise && question && <>
      <Panel>
        <View style={styles.row}>
          <AppText variant="label">{math.question} {state.index + 1} / {exercise.questions.length}</AppText>
          <Button label={math.back} variant="secondary" disabled={state.busy} onPress={session.back} />
        </View>
        <AppText variant="small">{math.answered} {answered} / {exercise.questions.length}</AppText>
        <ProgressBar label={math.answered} value={answered} total={exercise.questions.length} />
        <AppText accessibilityRole="header" variant="heading">{question.text}</AppText>
        <View accessibilityRole="radiogroup" style={ui.stackSmall}>
          {question.options.map((option, index) => {
            const checked = answers[question.id] === index + 1;
            return <Pressable key={option} accessibilityRole="radio" accessibilityLabel={option}
              aria-checked={checked} accessibilityState={{ disabled: state.busy }} disabled={state.busy}
              style={[styles.option, checked && styles.selected]} onPress={() => session.choose(question.id, index + 1)}>
              <AppText variant="label" color={colors.primaryDark}>{math.letters[index]}</AppText>
              <AppText style={ui.grow}>{option}</AppText>
              <Icon name={checked ? 'radio-button-on' : 'radio-button-off'} size={19} />
            </Pressable>;
          })}
        </View>
        <View style={styles.row}>
          <Button label={math.previous} variant="secondary" disabled={state.index === 0 || state.busy}
            onPress={() => session.go(state.index - 1)} />
          <Button label={math.next} variant="secondary" disabled={state.index === exercise.questions.length - 1 || state.busy}
            onPress={() => session.go(state.index + 1)} />
        </View>
        {!state.issue && answered > 0 && <AppText variant="small" accessibilityLiveRegion="polite">
          {state.syncing || Object.keys(state.pending).length ? math.saving : math.saved}
        </AppText>}
      </Panel>
      <Panel>
        <AppText accessibilityRole="header" variant="heading">{math.questionList}</AppText>
        <View style={ui.wrap}>
          {exercise.questions.map(({ id }, index) => <Pressable key={id} accessibilityRole="button"
            accessibilityLabel={`${math.question} ${index + 1} · ${answers[id] ? math.answered : math.unanswered}`}
            accessibilityState={{ selected: index === state.index, disabled: state.busy }} disabled={state.busy}
            style={[styles.number, answers[id] ? styles.answered : undefined, index === state.index && styles.selected]}
            onPress={() => session.go(index)}><AppText variant="label">{index + 1}</AppText></Pressable>)}
        </View>
        {confirming ? <>
          <Notice>{math.confirm}{'\n'}{math.unanswered} {exercise.questions.length - answered}</Notice>
          <Button label={math.submit} busy={state.busy} onPress={async () => {
            await session.submit();
            setConfirming(false);
          }} />
          <Button label={math.cancel} variant="secondary" disabled={state.busy} onPress={() => setConfirming(false)} />
        </> : <Button label={math.submit} onPress={() => setConfirming(true)} />}
      </Panel>
    </>}
    {state.screen === 'result' && state.result && <ResultView result={state.result} back={session.back} />}
  </ScreenContainer>;
}

function ResultView({ result, back }: { result: Result; back: () => void }) {
  return <>
    <Panel style={styles.score}>
      <AppText accessibilityRole="header" variant="title">{math.result}</AppText>
      <AppText>{math.grade(result.grade)} · {math.day(result.day)} · {result.date}</AppText>
      <AppText variant="hero" color={colors.primaryDark}>{math.marks(result.marks)}</AppText>
      <AppText>{math.correct} {result.correct} · {math.incorrect} {result.incorrect} · {math.unanswered} {result.unanswered}</AppText>
      <Button label={math.back} variant="secondary" onPress={back} />
    </Panel>
    {result.reviews.map((item, index) => <Panel key={item.id}>
      <AppText variant="small">{math.question} {index + 1} / {result.reviews.length}</AppText>
      <AppText variant="heading">{item.text}</AppText>
      <AppText color={item.selected === item.correctOption ? colors.green : item.selected ? colors.red : colors.muted}>
        {math.yourAnswer} · {item.selected ? item.options[item.selected - 1] : math.blank}
      </AppText>
      <AppText color={colors.green}>{math.correctAnswer} · {item.options[item.correctOption - 1]}</AppText>
      <View style={styles.explanation}>
        <AppText variant="label">{math.explanation}</AppText>
        <AppText>{item.explanation}</AppText>
      </View>
    </Panel>)}
  </>;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  input: {
    minHeight: 48, borderWidth: 1, borderColor: colors.line, borderRadius: radius.control,
    paddingHorizontal: 12, color: colors.text, backgroundColor: colors.white, fontFamily: font.regular, fontSize: 16,
  },
  history: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 12 },
  option: {
    minHeight: 52, borderWidth: 1, borderColor: colors.line, borderRadius: radius.control,
    padding: 10, flexDirection: 'row', gap: 10, alignItems: 'center',
  },
  number: {
    minWidth: 46, minHeight: 46, borderRadius: radius.control, borderWidth: 1,
    borderColor: colors.line, justifyContent: 'center', alignItems: 'center',
  },
  selected: { backgroundColor: colors.sage, borderColor: colors.primary },
  answered: { backgroundColor: colors.mint },
  score: { backgroundColor: colors.sage },
  explanation: { padding: 10, backgroundColor: colors.sage, borderRadius: radius.control },
});
