import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Button, Icon, Notice, Panel, ui, type IconName } from '@/components/ui/primitives';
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
        <Panel style={styles.profile}>
          <View style={ui.row}>
            <View style={styles.avatar}>
              <Icon name="person" size={23} color={colors.primaryDark} />
            </View>
            <View style={ui.grow}>
              <AppText variant="small" color={colors.muted}>{ta.profileTitle}</AppText>
              <AppText variant="heading" accessibilityRole="header">{profile.name}</AppText>
              <AppText variant="small" color={colors.muted}>{ta.grade(profile.grade)}</AppText>
            </View>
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
        <AppText variant="heading" accessibilityRole="header">{ta.support}</AppText>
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
          <InfoRow icon="shield-checkmark-outline" title={ta.privacy} divider onPress={() => router.push('/privacy')} />
          <InfoRow icon="help-circle-outline" title="Get Help" divider onPress={() => router.push('/support')} />
        </View>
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
  onPress,
}: {
  icon: IconName;
  title?: string;
  text?: string;
  divider?: boolean;
  onPress?: () => void;
}) {
  const content = (
    <>
      <View style={styles.iconBox}>
        <Icon name={icon} size={17} color={colors.primaryDark} />
      </View>
      <View style={ui.grow}>
        {title ? <AppText variant="label" color={colors.textStrong}>{title}</AppText> : null}
        {text ? <AppText variant="small" color={colors.muted}>{text}</AppText> : null}
      </View>
      {onPress ? <Icon name="chevron-forward" size={16} color={colors.muted} /> : null}
    </>
  );

  return (
    <View>
      {divider ? <View style={styles.insetDivider} /> : null}
      {onPress ? (
        <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
          {content}
        </Pressable>
      ) : <View style={styles.row}>{content}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { gap: 14 },
  avatar: {
    width: 56, height: 56, borderRadius: radius.pill,
    backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center',
  },
  identity: { alignItems: 'center', paddingVertical: 24, gap: 5 },
  logoFrame: {
    width: 70,
    height: 70,
    borderRadius: 20,
    backgroundColor: colors.paper,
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
    borderColor: colors.line,
    backgroundColor: colors.paper,
    overflow: 'hidden',
  },
  insetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.line,
    marginStart: 58,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 52,
  },
  iconBox: {
    width: 30, height: 30, borderRadius: 8, backgroundColor: colors.sage,
    alignItems: 'center', justifyContent: 'center',
  },
  pressed: { backgroundColor: colors.input },
});
