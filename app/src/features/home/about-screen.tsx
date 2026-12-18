import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Badge, Icon, Notice, ui, type IconName } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, radius, size, space } from '@/constants/theme';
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
      {profile ? (
        <View style={styles.section}>
          <AppText variant="heading" accessibilityRole="header">{ta.profileTitle}</AppText>
          <View style={[styles.grouped, styles.profile]}>
            <View style={styles.avatar}>
              <Icon name="person-outline" size={24} color={colors.primaryDark} />
            </View>
            <View style={[ui.grow, styles.profileDetails]}>
              <AppText variant="heading">{profile.name}</AppText>
              <Badge label={ta.grade(profile.grade)} />
            </View>
          </View>
        </View>
      ) : null}

      <View style={styles.section}>
        <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>
          {ta.about}
        </AppText>
        <View style={styles.grouped}>
          <View style={[styles.row, styles.identity]}>
            <Image source={academy.logo ? { uri: academy.logo } : logo}
              style={styles.logo} resizeMode="contain" accessible={false} />
            <AppText color={colors.textStrong} variant="label" style={ui.grow}>{academy.name}</AppText>
          </View>
          <AboutRow icon="book-outline" text={ta.aboutPractice} divider />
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
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg },
  profileDetails: { gap: space.xs },
  avatar: {
    width: size.button, height: size.button, borderRadius: radius.pill,
    backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center',
  },
  identity: { backgroundColor: colors.input },
  logo: { width: 40, height: 48, borderRadius: radius.small, backgroundColor: colors.paper },
  section: { gap: space.sm },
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
    marginStart: 64,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 56,
  },
  iconBox: {
    width: 36, height: 36, borderRadius: radius.icon, backgroundColor: colors.sage,
    alignItems: 'center', justifyContent: 'center',
  },
  destructiveIcon: { backgroundColor: colors.rose },
  pressed: { backgroundColor: colors.input },
  disabled: { opacity: 0.5 },
  version: { textAlign: 'center', paddingVertical: space.xs },
});
