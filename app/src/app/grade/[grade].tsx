import { useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { GradeScreen } from '@/features/grades/grade-screen';

export default function GradeRoute() {
  const { grade } = useLocalSearchParams<{ grade: string }>();
  const parsed = parseGrade(grade);
  return parsed ? <GradeScreen key={parsed} grade={parsed} /> : <MissingScreen />;
}
