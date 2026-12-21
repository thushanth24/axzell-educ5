import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Icon, IconTile, Notice, Panel, ui, type IconName } from '@/components/ui/primitives';
import { colors, radius, space } from '@/constants/theme';
import { ta } from '@/constants/tamil';
import { academy } from '@/constants/academy';
import { privacySections, readSupportEmail, supportSections } from '../../../../shared/app-information';
import { useStudentSession } from '@/features/auth/student-session-provider';

const privacyIcons: IconName[] = ['person-circle-outline', 'stats-chart-outline', 'play-circle-outline', 'trash-outline'];
const supportIcons: IconName[] = ['key-outline', 'person-outline'];

export function AppInformationScreen({ privacy }: { privacy?: boolean }) {
  const router = useRouter();
  const { profile } = useStudentSession();
  const sections = privacy ? privacySections : supportSections;
  const icons = privacy ? privacyIcons : supportIcons;
  const email = readSupportEmail(process.env.EXPO_PUBLIC_SUPPORT_EMAIL);
  const [emailError, setEmailError] = useState(false);

  async function openEmail() {
    setEmailError(false);
    try {
      await Linking.openURL(`mailto:${email}`);
    } catch {
      setEmailError(true);
    }
  }

  const contact = (
    <View style={styles.contact}>
      <View style={styles.contactIdentity}>
        <View style={styles.contactIcon}>
          <Icon name="mail-outline" color={colors.gold} size={26} />
        </View>
        <View style={ui.grow}>
          <AppText variant="heading" accessibilityRole="header" color={colors.white}>{ta.contact}</AppText>
          <AppText variant="small" color={colors.onForest} selectable>{email}</AppText>
        </View>
      </View>
      <Button variant="inverse" icon="mail-outline" label={ta.emailSupport} onPress={() => void openEmail()} />
      {emailError ? <Notice alert>{ta.emailOpenError}</Notice> : null}
    </View>
  );

  const informationSections = sections.map(({ title, body }, index) => {
    const content = (
      <>
        <View style={styles.sectionHeading}>
          <IconTile name={icons[index]} compact={privacy} tone={!privacy && index === 0 ? 'sky' : 'sage'} />
          <AppText style={ui.grow} variant="label" accessibilityRole="header" color={colors.textStrong}>{title}</AppText>
        </View>
        <AppText>{body}</AppText>
      </>
    );
    return privacy ? (
      <View key={title} style={[styles.section, index > 0 && styles.divider]}>{content}</View>
    ) : <Panel key={title} style={styles.section}>{content}</Panel>;
  });

  return (
    <ScreenContainer title={privacy ? ta.privacy : ta.getHelp} back={() => {
      if (router.canGoBack()) router.back();
      else router.replace(profile ? '/' : '/login');
    }}>
      {privacy ? (
        <View style={styles.privacyHeader}>
          <View style={styles.privacyIcon}>
            <Icon name="shield-checkmark-outline" size={30} color={colors.primaryDark} />
          </View>
          <View style={ui.grow}>
            <AppText variant="title" accessibilityRole="header" color={colors.textStrong}>{ta.privacyPolicy}</AppText>
            <AppText variant="small" color={colors.muted}>{academy.name}</AppText>
          </View>
        </View>
      ) : contact}
      <View style={styles.sectionGroup}>
        {!privacy ? <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>{ta.commonQuestions}</AppText> : null}
        {privacy ? <Panel style={styles.article}>{informationSections}</Panel> : informationSections}
      </View>
      {privacy && contact}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  contact: {
    backgroundColor: colors.forest, borderRadius: radius.hero, padding: space.xl, gap: space.lg,
  },
  contactIdentity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  contactIcon: {
    width: 52, height: 52, borderRadius: radius.card, backgroundColor: colors.forestLight,
    alignItems: 'center', justifyContent: 'center',
  },
  privacyHeader: {
    flexDirection: 'row', alignItems: 'center', gap: space.lg, backgroundColor: colors.sage,
    padding: space.lg, borderRadius: radius.hero, borderWidth: 1, borderColor: colors.greenLine,
  },
  privacyIcon: {
    width: 60, height: 60, borderRadius: radius.card, backgroundColor: colors.paper,
    alignItems: 'center', justifyContent: 'center',
  },
  sectionGroup: { gap: space.md },
  article: { gap: 0, padding: 0 },
  section: { padding: space.lg, gap: space.md },
  sectionHeading: { flexDirection: 'row', gap: space.md, alignItems: 'center' },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
});
