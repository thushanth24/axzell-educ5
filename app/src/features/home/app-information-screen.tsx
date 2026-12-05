import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Panel } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { privacySections, readSupportEmail, supportSections } from '../../../../shared/app-information';
import { useStudentSession } from '@/features/auth/student-session-provider';

export function AppInformationScreen({ privacy }: { privacy?: boolean }) {
  const router = useRouter();
  const { profile } = useStudentSession();
  const sections = privacy ? privacySections : supportSections;
  const email = readSupportEmail(process.env.EXPO_PUBLIC_SUPPORT_EMAIL);

  return (
    <ScreenContainer title={privacy ? ta.privacy : ta.support} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace(profile ? '/' : '/login');
    }}>
      {sections.map(({ title, body }) => (
        <Panel key={title}>
          <AppText variant="heading" accessibilityRole="header">{title}</AppText>
          <AppText>{body}</AppText>
        </Panel>
      ))}
      <Panel>
        <AppText variant="heading" accessibilityRole="header">{ta.contact}</AppText>
        <AppText selectable>{email}</AppText>
      </Panel>
    </ScreenContainer>
  );
}
