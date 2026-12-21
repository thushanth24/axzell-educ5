import { Redirect, useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { ReviewScreen } from '@/features/review/review-screen';
import { useStudentSession } from '@/features/auth/student-session-provider';

export default function ReviewRoute() {
  const params = useLocalSearchParams<{ grade: string; attempt?: string; date?: string; filter?: string }>();
  const { profile } = useStudentSession();
  const grade = parseGrade(params.grade);
  if (!profile) return null;
  if (!grade) return <MissingScreen />;
  if (grade !== profile.grade) return <Redirect href="/practice" />;
  return (
    <ReviewScreen
      key={`${profile.id}:${grade}:${params.attempt ?? ''}:${params.filter ?? ''}`}
      grade={grade}
      id={params.attempt}
      date={params.date}
      initialFilter={params.filter === 'needs-review' ? 'needs-review' : 'all'}
    />
  );
}
