import { Redirect, useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { QuizScreen } from '@/features/quiz/quiz-screen';
import { useStudentSession } from '@/features/auth/student-session-provider';
import { colomboDate, isQuizDate } from '@/utils/date';

export default function QuizRoute() {
  const { grade, date } = useLocalSearchParams<{ grade: string; date?: string }>();
  const { profile } = useStudentSession();
  const parsed = parseGrade(grade);
  if (!profile) return null;
  if (!parsed) return <MissingScreen />;
  if (parsed !== profile.grade) return <Redirect href="/practice" />;
  if (date !== undefined && (!isQuizDate(date) || date > colomboDate())) return <Redirect href="/practice" />;
  return <QuizScreen key={`${profile.id}:${parsed}:${date ?? 'today'}`} grade={parsed} date={date} />;
}
