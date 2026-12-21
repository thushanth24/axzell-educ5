import { Redirect, useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { GradeScreen } from '@/features/grades/grade-screen';
import { useStudentSession } from '@/features/auth/student-session-provider';

export default function GradeRoute() {
  const { grade } = useLocalSearchParams<{ grade: string }>();
  const { profile } = useStudentSession();
  const parsed = parseGrade(grade);
  if (!profile) return null;
  if (!parsed) return <MissingScreen />;
  if (parsed !== profile.grade) return <Redirect href="/practice" />;
  return <GradeScreen key={`${profile.id}:${parsed}`} grade={parsed} />;
}
