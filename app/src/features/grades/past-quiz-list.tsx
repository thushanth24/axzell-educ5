import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, View } from 'react-native';
import { AppText, Button, Icon, IconTile, Notice, ui } from '@/components/ui/primitives';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { colors, radius, space } from '@/constants/theme';
import { useProfileAttempts } from '@/hooks/use-profile-attempts';
import { demoMode, quizProvider } from '@/services/quiz-provider';
import type { Attempt, GradeLevel, QuizSummary } from '@/types/education';
import { colomboDate, formatQuizDate, nextColomboMidnight } from '@/utils/date';
import { quizRoute, resultRoute } from '@/utils/routes';

const pageSize = 20;
type Archive = {
  status: 'loading' | 'ready' | 'error';
  quizzes: QuizSummary[];
  saved: Attempt[];
  before?: string;
  loadingMore: boolean;
};

export function PastQuizList({ grade }: { grade: GradeLevel }) {
  const router = useRouter();
  const repository = useProfileAttempts();
  const request = useRef<(before?: string) => Promise<void>>(async () => {});
  const [archive, setArchive] = useState<Archive>({
    status: 'loading', quizzes: [], saved: [], loadingMore: false,
  });

  useFocusEffect(useCallback(() => {
    if (!repository) return;
    const attempts = repository;
    let active = true;
    let busy = false;
    let rollover: ReturnType<typeof setTimeout>;

    async function load(before?: string) {
      if (busy) return;
      busy = true;
      setArchive(current => ({
        ...current, status: before ? current.status : 'loading', loadingMore: !!before,
      }));
      const today = colomboDate();
      const [local, remote] = await Promise.allSettled([
        attempts.listBefore(grade, today, demoMode),
        Promise.resolve().then(() => quizProvider().listPastQuizzes(grade, before ?? today)),
      ]);
      busy = false;
      if (!active) return;
      setArchive(current => {
        const saved = local.status === 'fulfilled' ? local.value : current.saved;
        if (remote.status === 'rejected') return {
          ...current, saved, status: 'error', loadingMore: false,
        };
        const page = remote.value.slice(0, pageSize);
        const earlier = before ? current.quizzes : [];
        const quizzes = [...earlier, ...page.filter(quiz => !earlier.some(item => item.id === quiz.id))];
        return {
          status: 'ready', saved, quizzes, loadingMore: false,
          before: remote.value.length > pageSize ? page.at(-1)?.quizDate : undefined,
        };
      });
    }

    function refresh() {
      clearTimeout(rollover);
      rollover = setTimeout(refresh, Math.max(nextColomboMidnight() - Date.now() + 300, 500));
      void load();
    }

    request.current = load;
    refresh();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') refresh();
    });
    return () => {
      active = false;
      request.current = async () => {};
      clearTimeout(rollover);
      subscription.remove();
    };
  }, [grade, repository]));

  const savedById = new Map(archive.saved.map(attempt => [attempt.quiz.id, attempt]));
  const items = archive.quizzes.map(quiz => ({ quiz, attempt: savedById.get(quiz.id) }));
  const listed = new Set(items.map(item => item.quiz.id));
  for (const attempt of archive.saved) {
    // Completed results remain available locally, even when the published quiz is no longer listed.
    if (!listed.has(attempt.quiz.id) && (attempt.result || archive.status === 'error')) {
      const { id, grade, quizDate, questions } = attempt.quiz;
      items.push({ quiz: { id, grade, quizDate, questionCount: questions.length }, attempt });
    }
  }
  items.sort((a, b) => b.quiz.quizDate.localeCompare(a.quiz.quizDate));

  return <View style={styles.section}>
    <AppText variant="heading" accessibilityRole="header">{ta.pastQuizzes}</AppText>
    {archive.status === 'loading' && !items.length ? <LoadingState /> : null}
    {archive.status === 'error' && !items.length ? (
      <ErrorState message={ta.pastQuizzesError} retry={() => void request.current()} />
    ) : null}
    {archive.status === 'ready' && !items.length ? (
      <EmptyState icon="calendar-outline" message={ta.noPastQuizzes} />
    ) : null}
    {items.length > 0 && <View style={styles.group}>
      {items.map(({ quiz, attempt }) => (
        <PastQuizRow key={quiz.id} quiz={quiz} attempt={attempt}
          open={() => router.push(attempt?.result ? resultRoute(attempt) : quizRoute(grade, quiz.quizDate))} />
      ))}
    </View>}
    {archive.status === 'error' && items.length > 0 && <Notice>{ta.pastQuizzesError}</Notice>}
    {(archive.before || (archive.status === 'error' && items.length > 0)) && (
      <Button label={archive.status === 'error' ? ta.retry : ta.loadMoreQuizzes}
        variant="secondary" icon="chevron-down" busy={archive.loadingMore}
        onPress={() => void request.current(archive.status === 'error' ? undefined : archive.before)} />
    )}
  </View>;
}

function PastQuizRow({ quiz, attempt, open }: { quiz: QuizSummary; attempt?: Attempt; open: () => void }) {
  const result = attempt?.result;
  const completed = !!result;
  const inProgress = attempt?.status === 'in-progress';
  const action = completed ? ta.viewResult : inProgress ? ta.resume : ta.start;
  const detail = result
    ? `${ta.points} · ${result.correct}/${quiz.questionCount}`
    : inProgress ? `${ta.answered} · ${Object.keys(attempt.answers).length}/${quiz.questionCount}`
      : `${quiz.questionCount} ${ta.total}`;

  return <Pressable accessibilityRole="button"
    accessibilityLabel={`${formatQuizDate(quiz.quizDate)}, ${detail}, ${action}`}
    onPress={open} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
    <IconTile name={completed ? 'checkmark-circle-outline' : inProgress ? 'time-outline' : 'calendar-outline'}
      tone={completed ? 'sage' : inProgress ? 'yellow' : 'sky'} />
    <View style={ui.grow}>
      <AppText variant="label" color={colors.textStrong}>{formatQuizDate(quiz.quizDate)}</AppText>
      <AppText variant="small" color={colors.muted}>{detail}</AppText>
      <AppText variant="small" color={colors.primary}>{action}</AppText>
    </View>
    <Icon name="chevron-forward" size={17} color={colors.muted} />
  </Pressable>;
}

const styles = StyleSheet.create({
  section: { gap: space.sm },
  group: { gap: space.sm },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 64,
    backgroundColor: colors.paper, borderColor: colors.line, borderWidth: 1,
    borderRadius: radius.card, padding: space.md,
  },
  pressed: { backgroundColor: colors.sage },
});
