import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, ui } from '@/components/ui/primitives';
import { View } from 'react-native';
import { LoadingState } from '@/components/ui/states';
import { ta } from '@/constants/tamil';
import { useStudentSession } from '@/features/auth/student-session-provider';
import { GradePractice } from '@/features/grades/grade-screen';
import { PastQuizList } from '@/features/grades/past-quiz-list';

export default function PracticeScreen() {
  const { profile } = useStudentSession();
  if (!profile) return <ScreenContainer tab title={ta.practiceTab}><LoadingState /></ScreenContainer>;

  return (
    <ScreenContainer tab title={ta.practiceTab} subtitle={ta.grade(profile.grade)}>
      <View style={ui.stackSmall}>
        <AppText variant="heading" accessibilityRole="header">{ta.today}</AppText>
        <GradePractice key={`${profile.id}:${profile.grade}`} grade={profile.grade} featured />
      </View>
      <PastQuizList key={`${profile.id}:${profile.grade}`} grade={profile.grade} />
    </ScreenContainer>
  );
}
