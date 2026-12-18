import { AdaptiveColumns } from '@/components/layout/adaptive-columns';
import { ScreenContainer } from '@/components/layout/screen-container';
import { LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { useStudentSession } from '@/features/auth/student-session-provider';
import { GradeSelection } from '@/features/grades/grade-selection';
import { GradePractice } from '@/features/grades/grade-screen';
import { PracticeGuide } from '@/features/grades/practice-guide';

export default function PracticeScreen() {
  const { profile } = useStudentSession();
  if (!profile) return <ScreenContainer tab title={ta.practiceTab}><LoadingState /></ScreenContainer>;

  return (
    <ScreenContainer tab layout="workspace" title={ta.practiceTab} subtitle={ta.grade(profile.grade)}>
      <AdaptiveColumns primary={<GradePractice key={`${profile.id}:${profile.grade}`} grade={profile.grade} />}
        secondary={<><GradeSelection /><PracticeGuide /></>} />
    </ScreenContainer>
  );
}
