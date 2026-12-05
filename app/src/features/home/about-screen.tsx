import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Icon, Notice, Panel, ui } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import { DeleteAccountControl } from '@/features/auth/delete-account-control';
import { useStudentSession } from '@/features/auth/student-session-provider';

const mark: number = require('../../../assets/images/axzell-mark.webp');

export function AboutScreen() {
  const { profile, signOut } = useStudentSession();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function leaveProfile() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await signOut();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScreenContainer tab title={ta.aboutTab}>
      {profile ? (
        <Panel>
          <AppText variant="heading" accessibilityRole="header">{ta.profileTitle}</AppText>
          <View style={ui.stackSmall}>
            <AppText variant="label">{profile.name}</AppText>
            <AppText variant="small" color={colors.muted}>{ta.grade(profile.grade)}</AppText>
          </View>
          {error ? <Notice alert>{ta.profileStorageError}</Notice> : null}
          <Button label={ta.signOut} variant="secondary" icon="log-out-outline" busy={busy} onPress={() => void leaveProfile()} />
          <DeleteAccountControl disabled={busy} />
        </Panel>
      ) : null}
      <BrandSurface style={styles.identity}>
        <View style={styles.logoFrame}>
          <Image
            source={academy.logo ? { uri: academy.logo } : mark}
            style={styles.logo}
            resizeMode="contain"
            accessible={false}
          />
        </View>
        <AppText variant="hero" accessibilityRole="header" color={colors.white} style={ui.centerText}>
          {academy.name}
        </AppText>
        <AppText color={colors.onForest} style={ui.centerText}>
          {ta.tagline}
        </AppText>
      </BrandSurface>

      <View style={styles.section}>
        <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>
          {ta.about}
        </AppText>
        <View style={styles.grouped}>
          <InfoRow icon="book-outline" text={ta.aboutPractice} />
          <InfoRow icon="phone-portrait-outline" text={ta.offlineAccess} divider />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.grouped}>
          {academy.contact ? <InfoRow icon="mail-outline" title={ta.contact} text={academy.contact} /> : null}
          {academy.privacy ? (
            <InfoRow icon="shield-checkmark-outline" title={ta.privacy} text={academy.privacy} divider={!!academy.contact} />
          ) : null}
          <InfoRow
            icon="information-circle-outline"
            title={ta.version}
            text={academy.version}
            divider={!!academy.contact || !!academy.privacy}
          />
        </View>
      </View>

      <View style={ui.stackSmall}>
        <Button label={ta.privacy} variant="secondary" icon="shield-checkmark-outline" onPress={() => router.push('/privacy')} />
        <Button label={ta.support} variant="secondary" icon="help-circle-outline" onPress={() => router.push('/support')} />
      </View>
      <TeacherIntroduction />
    </ScreenContainer>
  );
}

function InfoRow({
  icon,
  title,
  text,
  divider = false,
}: {
  icon: 'book-outline' | 'phone-portrait-outline' | 'mail-outline' | 'shield-checkmark-outline' | 'information-circle-outline';
  title?: string;
  text: string;
  divider?: boolean;
}) {
  return (
    <View>
      {divider ? <View style={styles.insetDivider} /> : null}
      <View style={styles.row}>
        <View style={styles.iconBox}>
          <Icon name={icon} size={18} color={colors.primary} />
        </View>
        <View style={ui.grow}>
          {title ? (
            <AppText variant="label" color={colors.textStrong}>
              {title}
            </AppText>
          ) : null}
          <AppText variant="small" color={colors.muted}>
            {text}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  identity: { alignItems: 'center', paddingVertical: 24, gap: 5 },
  logoFrame: {
    width: 70,
    height: 70,
    borderRadius: 20,
    backgroundColor: colors.paper,
    borderWidth: 2,
    borderColor: colors.goldLight,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 9,
    marginBottom: 7,
  },
  logo: { width: '100%', height: '100%' },
  section: { gap: 9 },
  grouped: {
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.lineStrong,
    backgroundColor: colors.paper,
    overflow: 'hidden',
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    marginStart: 52,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconBox: { width: 24, alignItems: 'center', paddingTop: 1 },
});
