import { ScreenContainer } from '@/components/layout/screen-container';
import { ta } from '@/constants/tamil';
import { GradeSelection } from '@/features/grades/grade-selection';

export default function PracticeScreen() {
  return <ScreenContainer title={ta.practiceTab} tab><GradeSelection /></ScreenContainer>;
}
