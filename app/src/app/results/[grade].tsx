import { Redirect, useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { ResultsScreen } from '@/features/results/results-screen';
import { useStudentSession } from '@/features/auth/student-session-provider';

export default function ResultsRoute() {
  const params = useLocalSearchParams<{ grade: string; attempt?: string; date?: string }>();
  const { profile } = useStudentSession();
  const grade = parseGrade(params.grade);
  if (!profile) return null;
  if (!grade) return <MissingScreen />;
  if (grade !== profile.grade) return <Redirect href="/practice" />;
  return <ResultsScreen key={`${profile.id}:${grade}:${params.attempt ?? ''}`} grade={grade} id={params.attempt} date={params.date} />;
}
