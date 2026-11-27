import { useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { ResultsScreen } from '@/features/results/results-screen';

export default function ResultsRoute() {
  const params = useLocalSearchParams<{ grade: string; attempt?: string; date?: string }>();
  const grade = parseGrade(params.grade);
  return grade ? <ResultsScreen key={`${grade}:${params.attempt ?? ''}`} grade={grade} id={params.attempt} date={params.date} /> : <MissingScreen />;
}
