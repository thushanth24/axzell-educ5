import { useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { ReviewScreen } from '@/features/review/review-screen';

export default function ReviewRoute() {
  const params = useLocalSearchParams<{ grade: string; attempt?: string; date?: string; filter?: string }>();
  const grade = parseGrade(params.grade);
  return grade ? (
    <ReviewScreen
      key={`${grade}:${params.attempt ?? ''}:${params.filter ?? ''}`}
      grade={grade}
      id={params.attempt}
      date={params.date}
      initialFilter={params.filter === 'needs-review' ? 'needs-review' : 'all'}
    />
  ) : (
    <MissingScreen />
  );
}
