import { useEffect, useRef, useState, useSyncExternalStore, type ComponentRef } from 'react';
import { AppState, Image, Platform, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { ScreenContainer, screenStyles } from '@/components/layout/screen-container';
import { AnswerOption } from '@/components/ui/answer-option';
import { Overlay } from '@/components/ui/overlay';
import { AppText, Button, Icon, IconButton, Notice, Panel, ui, type IconName } from '@/components/ui/primitives';
import { ProgressBar } from '@/components/ui/progress-bar';
import { QuestionGrid } from '@/components/ui/question-grid';
import { colors, font, radius } from '@/constants/theme';
import type { Result } from '@math/session';
import { math } from '@math/tamil';
import { newMathSession } from './math-client';

const mathArt: number = require('../../../assets/images/mathematics-art.webp');

export function MathScreen({ profileId }: { profileId: number }) {
  const [session] = useState(() => newMathSession(profileId));
  const state = useSyncExternalStore(session.subscribe, session.snapshot, session.snapshot);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [modal, setModal] = useState<'navigator' | 'submit' | null>(null);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    void session.start();
    const subscription = AppState.addEventListener('change', (status) => {
      if (Platform.OS !== 'web') session.setAuthRefresh(status === 'active');
      if (status === 'active') void session.sync();
    });
    return () => {
      subscription.remove();
      session.setAuthRefresh(false);
    };
  }, [session]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [state.screen, state.index]);

  const dashboard = state.dashboard;
  const exercise = dashboard?.exercise;
  const answers = { ...exercise?.answers, ...state.pending };
  const answered = Object.keys(answers).length;
  const question = exercise?.questions[state.index];
  const inExercise = state.screen === 'exercise' && exercise != null && question != null;
  const lastQuestion = inExercise && state.index === exercise.questions.length - 1;

  async function signIn() {
    if (state.busy || !email.trim() || !password) return;
    await session.signIn(email, password);
    if (session.snapshot().screen !== 'sign-in') {
      setPassword('');
      setPasswordVisible(false);
    }
  }

  return (
    <>
      <ScreenContainer
        tab
        decorated
        title={inExercise ? `${math.question} ${state.index + 1} / ${exercise.questions.length}` : math.tab}
        subtitle={inExercise ? `${math.answered} ${answered} / ${exercise.questions.length}` : undefined}
        back={inExercise ? () => { if (!state.busy) session.back(); } : undefined}
        headerRight={inExercise ? (
          <>
            <IconButton label={math.questionList} icon="grid-outline" disabled={state.busy} onPress={() => setModal('navigator')} />
            <IconButton label={math.submit} icon="flag-outline" tone="tint" disabled={state.busy} onPress={() => setModal('submit')} />
          </>
        ) : null}
        topBar={inExercise ? (
          <View style={screenStyles.toolbarProgress}>
            <ProgressBar label={math.answered} value={answered} total={exercise.questions.length} />
          </View>
        ) : null}
        scrollRef={scroll}
        keyboardShouldPersistTaps="handled"
        footer={inExercise ? (
          <View style={styles.navRow}>
            <Button
              style={styles.prevBtn}
              label={math.previous}
              icon="chevron-back"
              variant="secondary"
              disabled={state.index === 0 || state.busy}
              onPress={() => session.go(state.index - 1)}
            />
            <Button
              style={styles.nextBtn}
              label={lastQuestion ? math.submit : math.next}
              icon={lastQuestion ? 'flag-outline' : 'chevron-forward'}
              iconPosition="end"
              disabled={state.busy}
              onPress={() => lastQuestion ? setModal('submit') : session.go(state.index + 1)}
            />
          </View>
        ) : null}
      >
        {state.issue ? <Notice alert>{math.issues[state.issue]}</Notice> : null}
        {state.issue === 'save' ? (
          <Button
            label={math.retry}
            variant="secondary"
            disabled={state.busy || state.syncing}
            onPress={() => void session.sync()}
          />
        ) : null}

        {state.screen === 'loading' ? (
          <Panel>
            {state.issue ? (
              <Button label={math.retry} variant="secondary" onPress={() => void session.start()} />
            ) : (
              <AppText accessibilityLiveRegion="polite" color={colors.muted}>
                {math.loading}
              </AppText>
            )}
          </Panel>
        ) : null}

        {state.screen === 'sign-in' ? (
          <>
            <MathPracticeBanner />
            <Panel>
              <View style={styles.accountBadge}>
                <Icon name="key-outline" size={14} color={colors.yellowText} />
                <AppText variant="small" color={colors.yellowText}>
                  {math.schoolAccountRequired}
                </AppText>
              </View>
              <AppText accessibilityRole="header" variant="title" color={colors.forest}>
                {math.signIn}
              </AppText>
              <View style={ui.stackSmall}>
                <AppText variant="label">{math.email}</AppText>
                <View style={styles.field}>
                  <Icon name="mail-outline" size={18} color={colors.muted} />
                  <TextInput
                    accessibilityLabel={math.email}
                    placeholder={math.email}
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                    value={email}
                    onChangeText={setEmail}
                    autoComplete="email"
                    keyboardType="email-address"
                    autoCorrect={false}
                    autoCapitalize="none"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordInput.current?.focus()}
                  />
                </View>
              </View>
              <View style={ui.stackSmall}>
                <AppText variant="label">{math.password}</AppText>
                <View style={styles.field}>
                  <Icon name="lock-closed-outline" size={18} color={colors.muted} />
                  <TextInput
                    ref={passwordInput}
                    accessibilityLabel={math.password}
                    placeholder={math.password}
                    placeholderTextColor={colors.muted}
                    style={styles.input}
                    value={password}
                    onChangeText={setPassword}
                    autoComplete="current-password"
                    secureTextEntry={!passwordVisible}
                    returnKeyType="go"
                    onSubmitEditing={() => void signIn()}
                  />
                  <IconButton
                    label={passwordVisible ? math.hidePassword : math.showPassword}
                    icon={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                    tone="ghost"
                    onPress={() => setPasswordVisible(!passwordVisible)}
                  />
                </View>
              </View>
              <Button
                label={math.signIn}
                busy={state.busy}
                disabled={!email.trim() || !password}
                icon="log-in-outline"
                onPress={() => void signIn()}
              />
            </Panel>
            <Notice>{math.credentialsHelp}</Notice>
          </>
        ) : null}

        {state.screen === 'dashboard' && dashboard ? (
          <>
            <MathPracticeBanner grade={dashboard.grade ?? undefined} />
            <Panel>
              <View style={styles.row}>
                <AppText accessibilityRole="header" variant="heading">
                  {math.today}
                </AppText>
                <Button label={math.signOut} variant="secondary" disabled={state.busy} onPress={() => void session.signOut()} />
              </View>
              {!dashboard.grade ? (
                <AppText>{math.noGrade}</AppText>
              ) : !exercise ? (
                <>
                  <AppText>{math.noExercise}</AppText>
                  <Button label={math.retry} variant="secondary" onPress={() => void session.start()} />
                </>
              ) : (
                <>
                  <AppText color={colors.muted}>
                    {math.day(exercise.day)} · {exercise.date}
                  </AppText>
                  <Button
                    label={exercise.submitted ? math.review : answered ? math.resume : math.begin}
                    disabled={state.busy}
                    onPress={() => {
                      if (exercise.submitted) void session.review(exercise.id);
                      else {
                        setModal(null);
                        session.open();
                      }
                    }}
                  />
                </>
              )}
            </Panel>
            <Panel>
              <AppText accessibilityRole="header" variant="label" color={colors.muted}>
                {math.history}
              </AppText>
              {!dashboard.history.length ? <AppText color={colors.muted}>{math.noHistory}</AppText> : null}
              {dashboard.history.map((item) => (
                <View key={item.id} style={[styles.row, styles.history]}>
                  <View style={ui.grow}>
                    <AppText variant="label">
                      {math.grade(item.grade)} · {math.day(item.day)}
                    </AppText>
                    <AppText variant="small">
                      {item.date} · {math.marks(item.marks)}
                    </AppText>
                    <AppText variant="small" color={colors.muted}>
                      {math.correct} {item.correct} · {math.incorrect} {item.incorrect}
                    </AppText>
                  </View>
                  <Button
                    label={math.review}
                    variant="secondary"
                    disabled={state.busy}
                    onPress={() => void session.review(item.id)}
                  />
                </View>
              ))}
            </Panel>
          </>
        ) : null}

        {inExercise ? (
          <Panel>
            <AppText accessibilityRole="header" variant="heading" color={colors.textStrong}>
              {question.text}
            </AppText>
            <View accessibilityRole="radiogroup" style={ui.stackSmall}>
              {question.options.map((option, index) => (
                <AnswerOption
                  key={option}
                  text={option}
                  letter={math.letters[index]}
                  selected={answers[question.id] === index + 1}
                  disabled={state.busy}
                  choose={() => session.choose(question.id, index + 1)}
                />
              ))}
            </View>
            {!state.issue && answered > 0 ? (
              <AppText variant="small" color={colors.green} accessibilityLiveRegion="polite">
                {state.syncing || Object.keys(state.pending).length ? math.saving : math.saved}
              </AppText>
            ) : null}
          </Panel>
        ) : null}

        {state.screen === 'result' && state.result ? <ResultView result={state.result} back={session.back} /> : null}
      </ScreenContainer>
      {modal === 'navigator' && inExercise ? (
        <Overlay title={`${math.questionList} (${answered} / ${exercise.questions.length})`} close={() => setModal(null)} sheet>
          <QuestionGrid
            questions={exercise.questions.map(({ id }) => ({ id, answered: Boolean(answers[id]) }))}
            current={state.index}
            label={(index, answered) => `${math.question} ${index + 1} · ${answered ? math.answered : math.unanswered}`}
            select={(index) => {
              setModal(null);
              session.go(index);
            }}
          />
        </Overlay>
      ) : null}
      {modal === 'submit' && inExercise ? (
        <Overlay title={math.submit} close={() => setModal(null)} dismissible={!state.busy}>
          <AppText>{math.confirm}</AppText>
          <Notice>{math.unanswered} {exercise.questions.length - answered}</Notice>
          <Button
            label={math.submit}
            busy={state.busy}
            onPress={async () => {
              await session.submit();
              setModal(null);
            }}
          />
          <Button label={math.cancel} variant="secondary" disabled={state.busy} onPress={() => setModal(null)} />
        </Overlay>
      ) : null}
    </>
  );
}

function MathPracticeBanner({ grade }: { grade?: 4 | 5 }) {
  const { width, fontScale } = useWindowDimensions();
  const showArt = width / fontScale >= 350;
  const details: readonly [IconName, string][] = [
    ['school-outline', grade ? math.grade(grade) : math.supportedGrades],
    ['clipboard-outline', math.practiceCount],
    ['checkmark-circle-outline', math.pointsPerAnswer],
  ];

  return (
    <BrandSurface style={styles.studyBanner}>
      <View style={ui.row}>
        <View style={styles.bannerIcon}><Icon name="calculator-outline" size={23} color={colors.onForest} /></View>
        <AppText accessibilityRole="header" variant="title" color={colors.white} style={ui.grow}>{math.title}</AppText>
      </View>
      <View style={styles.bannerDetails}>
        <View style={[ui.grow, ui.stackSmall]}>
          {details.map(([icon, label]) => (
            <View key={icon} style={ui.row}>
              <Icon name={icon} size={17} color={colors.onForest} />
              <AppText variant="small" color={colors.onForest} style={ui.grow}>{label}</AppText>
            </View>
          ))}
        </View>
        {showArt && <Image source={mathArt} resizeMode="contain" accessible={false} style={styles.mathArt} />}
      </View>
    </BrandSurface>
  );
}

function ResultView({ result, back }: { result: Result; back: () => void }) {
  return (
    <>
      <BrandSurface tone="teal">
        <View style={ui.row}>
          <Icon name="trophy-outline" size={23} color={colors.goldLight} />
          <AppText accessibilityRole="header" variant="heading" color={colors.white}>{math.result}</AppText>
        </View>
        <AppText variant="small" color={colors.onForest}>
          {math.grade(result.grade)} · {math.day(result.day)} · {result.date}
        </AppText>
        <AppText variant="hero" color={colors.goldLight}>
          {math.marks(result.marks)}
        </AppText>
        <AppText variant="small" color={colors.onForest}>
          {math.correct} {result.correct} · {math.incorrect} {result.incorrect} · {math.unanswered} {result.unanswered}
        </AppText>
      </BrandSurface>
      <Button label={math.back} variant="secondary" icon="chevron-back" onPress={back} />
      {result.reviews.map((item, index) => (
        <Panel key={item.id}>
          <AppText variant="small" color={colors.primaryDark}>
            {math.question} {index + 1} / {result.reviews.length}
          </AppText>
          <AppText variant="heading">{item.text}</AppText>
          <AppText color={item.selected === item.correctOption ? colors.green : item.selected ? colors.red : colors.muted}>
            {math.yourAnswer} · {item.selected ? item.options[item.selected - 1] : math.blank}
          </AppText>
          <AppText color={colors.green}>
            {math.correctAnswer} · {item.options[item.correctOption - 1]}
          </AppText>
          <View style={styles.explanation}>
            <AppText variant="label" color={colors.primaryDark}>
              {math.explanation}
            </AppText>
            <AppText>{item.explanation}</AppText>
          </View>
        </Panel>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  studyBanner: { backgroundColor: '#10503d', padding: 17, gap: 10 },
  bannerIcon: {
    width: 44, height: 44, borderRadius: radius.icon, borderWidth: 1, borderColor: colors.forestLine,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#ffffff14',
  },
  bannerDetails: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mathArt: { width: '35%', maxWidth: 150, height: 87 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  navRow: { flexDirection: 'row', gap: 10 },
  prevBtn: { flex: 1, minWidth: 0 },
  nextBtn: { flex: 1.35, minWidth: 0 },
  accountBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.yellow,
    borderWidth: 1,
    borderColor: colors.yellowLine,
  },
  field: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: colors.lineStrong,
    borderRadius: radius.control,
    paddingHorizontal: 11,
    backgroundColor: colors.input,
  },
  input: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 9,
    color: colors.text,
    fontFamily: font.regular,
    fontSize: 15,
  },
  history: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line, paddingTop: 10 },
  explanation: {
    padding: 10,
    backgroundColor: colors.sage,
    borderRadius: radius.control,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
  },
});
