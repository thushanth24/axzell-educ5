import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, IconTile, Panel, ui } from '@/components/ui/primitives';
import { colors, space } from '@/constants/theme';
import { ta } from '@/constants/tamil';
import { privacySections, readSupportEmail, supportSections } from '../../../../shared/app-information';
import { useStudentSession } from '@/features/auth/student-session-provider';

export function AppInformationScreen({ privacy }: { privacy?: boolean }) {
  const router = useRouter();
  const { profile } = useStudentSession();
  const sections = privacy ? privacySections : supportSections;
  const email = readSupportEmail(process.env.EXPO_PUBLIC_SUPPORT_EMAIL);

  const contact = <Panel style={ui.row}>
    <IconTile name="mail-outline" tone="sky" />
    <View style={ui.grow}>
      <AppText variant="label" accessibilityRole="header">{ta.contact}</AppText>
      <AppText color={colors.primaryDark} selectable>{email}</AppText>
    </View>
  </Panel>;

  return (
    <ScreenContainer title={privacy ? ta.privacy : ta.support} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace(profile ? '/' : '/login');
    }}>
      {!privacy && contact}
      <Panel style={styles.article}>
        {sections.map(({ title, body }, index) => (
          <View key={title} style={[styles.section, index > 0 && styles.divider]}>
            <AppText variant="question" accessibilityRole="header" color={colors.textStrong}>{title}</AppText>
            <AppText>{body}</AppText>
          </View>
        ))}
      </Panel>
      {privacy && contact}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  article: { gap: 0, padding: 0 },
  section: { padding: space.lg, gap: space.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
