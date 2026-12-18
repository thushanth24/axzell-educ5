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

  return (
    <ScreenContainer title={privacy ? ta.privacy : ta.support} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace(profile ? '/' : '/login');
    }}>
      <Panel style={styles.article}>
        {sections.map(({ title, body }, index) => (
          <View key={title} style={[styles.section, index > 0 && styles.divider]}>
            <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>{title}</AppText>
            <AppText>{body}</AppText>
          </View>
        ))}
      </Panel>
      <Panel style={ui.row}>
        <IconTile name="mail-outline" />
        <View style={ui.grow}>
          <AppText variant="label" accessibilityRole="header">{ta.contact}</AppText>
          <AppText variant="small" color={colors.primaryDark} selectable>{email}</AppText>
        </View>
      </Panel>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  article: { gap: 0, padding: 0 },
  section: { padding: space.lg, gap: space.sm },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
});
