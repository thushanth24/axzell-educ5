import { useLocalSearchParams } from 'expo-router';
import { MissingScreen } from '@/components/layout/missing-screen';
import { parseGrade } from '@/constants/grades';
import { QuizScreen } from '@/features/quiz/quiz-screen';

export default function QuizRoute() {
  const { grade } = useLocalSearchParams<{ grade: string }>();
  const parsed = parseGrade(grade);
  return parsed ? <QuizScreen key={parsed} grade={parsed} /> : <MissingScreen />;
}
