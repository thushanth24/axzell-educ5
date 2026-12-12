import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { BrandSurface } from '@/components/layout/brand-surface';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Icon, Notice, ui, type IconName } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, radius } from '@/constants/theme';
import { DeleteAccountControl } from '@/features/auth/delete-account-control';
import { useStudentSession } from '@/features/auth/student-session-provider';

const logo: number = require('../../../assets/images/axzell-logo.webp');

export function AboutScreen() {
  const { profile, signOut } = useStudentSession();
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
      <BrandSurface style={styles.identity}>
        <View style={styles.logoFrame}>
          <Image
            source={academy.logo ? { uri: academy.logo } : logo}
            style={styles.logo}
            resizeMode="contain"
            accessible={false}
          />
        </View>
        <View style={styles.identityText}>
          <AppText variant="title" accessibilityRole="header" color={colors.white}>{academy.name}</AppText>
          <AppText variant="small" color={colors.onForest}>{ta.tagline}</AppText>
        </View>
      </BrandSurface>

      {profile ? (
        <View style={styles.section}>
          <AppText variant="heading" accessibilityRole="header">{ta.profileTitle}</AppText>
          <View style={[styles.grouped, styles.profile]}>
            <View style={styles.avatar}>
              <Icon name="person-outline" size={24} color={colors.primaryDark} />
            </View>
            <View style={[ui.grow, styles.profileDetails]}>
              <AppText variant="heading">{profile.name}</AppText>
              <View style={styles.grade}>
                <AppText variant="small" color={colors.primaryDark}>{ta.grade(profile.grade)}</AppText>
              </View>
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>
          {ta.about}
        </AppText>
        <View style={styles.grouped}>
          <AboutRow icon="book-outline" text={ta.aboutPractice} />
          <AboutRow icon="phone-portrait-outline" text={ta.offlineAccess} divider />
        </View>
      </View>
      <TeacherIntroduction />

      <View style={styles.section}>
        <AppText variant="heading" accessibilityRole="header">{ta.support}</AppText>
        <View style={styles.grouped}>
          <AboutRow icon="help-circle-outline" title={ta.getHelp} href="/support" />
          <AboutRow icon="shield-checkmark-outline" title={ta.privacy} text={academy.privacy} divider href="/privacy" />
          {academy.contact ? <AboutRow icon="mail-outline" title={ta.contact} text={academy.contact} divider /> : null}
        </View>
      </View>

      {profile ? (
        <View style={styles.section}>
          <AppText variant="heading" accessibilityRole="header">{ta.account}</AppText>
          {error ? <Notice alert>{ta.signOutError}</Notice> : null}
          <View style={styles.grouped}>
            <AboutRow icon="log-out-outline" title={ta.signOut} busy={busy} onPress={() => void leaveProfile()} />
            <DeleteAccountControl
              disabled={busy}
              renderTrigger={(showConfirmation) => (
                <AboutRow icon="trash-outline" title={ta.deleteAccount} divider destructive disabled={busy} onPress={showConfirmation} />
              )}
            />
          </View>
        </View>
      ) : null}

      <AppText variant="small" color={colors.muted} style={styles.version}>{ta.version} {academy.version}</AppText>
    </ScreenContainer>
  );
}

function AboutRow({
  icon,
  title,
  text,
  divider = false,
  href,
  onPress,
  destructive = false,
  busy = false,
  disabled = false,
}: {
  icon: IconName;
  title?: string;
  text?: string;
  divider?: boolean;
  href?: Href;
  onPress?: () => void;
  destructive?: boolean;
  busy?: boolean;
  disabled?: boolean;
}) {
  const tint = destructive ? colors.red : colors.primaryDark;
  const content = (
    <>
      <View style={[styles.iconBox, destructive && styles.destructiveIcon]}>
        <Icon name={icon} size={18} color={tint} />
      </View>
      <View style={ui.grow}>
        {title ? <AppText variant="label" color={destructive ? tint : colors.textStrong}>{title}</AppText> : null}
        {text ? <AppText variant={title ? 'small' : 'body'} color={colors.muted}>{text}</AppText> : null}
      </View>
      {href ? <Icon name="chevron-forward" size={15} color={colors.muted} /> : null}
      {busy ? <ActivityIndicator size="small" color={tint} /> : null}
    </>
  );

  return (
    <View>
      {divider ? <View style={styles.insetDivider} /> : null}
      {href ? (
        <Link href={href} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={title}>
            {({ pressed }) => <View style={[styles.row, pressed && styles.pressed]}>{content}</View>}
          </Pressable>
        </Link>
      ) : onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ busy, disabled: disabled || busy }}
          disabled={disabled || busy}
          onPress={onPress}
          style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled]}
        >
          {content}
        </Pressable>
      ) : <View style={styles.row}>{content}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  profileDetails: { gap: 5 },
  avatar: {
    width: 52, height: 52, borderRadius: radius.pill,
    backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center',
  },
  grade: {
    alignSelf: 'flex-start', maxWidth: '100%', borderRadius: radius.pill,
    backgroundColor: colors.sage, paddingHorizontal: 10, paddingVertical: 3,
  },
  identity: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', minHeight: 112, gap: 14 },
  identityText: { flexBasis: 146, flexGrow: 1, flexShrink: 1, minWidth: 0, gap: 4 },
  logoFrame: {
    width: 84,
    height: 108,
    borderRadius: 17,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 5,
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
    marginStart: 62,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: 56,
  },
  iconBox: {
    width: 34, height: 34, borderRadius: radius.icon, backgroundColor: colors.sage,
    alignItems: 'center', justifyContent: 'center',
  },
  destructiveIcon: { backgroundColor: colors.rose },
  pressed: { backgroundColor: colors.input },
  disabled: { opacity: 0.5 },
  version: { textAlign: 'center', paddingTop: 2, paddingBottom: 6 },
});
