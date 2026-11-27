import { ScreenContainer } from '@/components/layout/screen-container';
import { SectionBanner } from '@/components/layout/section-banner';
import { ta } from '@/constants/tamil';
import { GradeSelection } from '@/features/grades/grade-selection';

export default function PracticeScreen() {
  return <ScreenContainer tab>
    <SectionBanner title={ta.practiceTab} intro={ta.practiceIntro} icon="clipboard-outline" />
    <GradeSelection />
  </ScreenContainer>;
}
