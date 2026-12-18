import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { AdaptiveColumns } from '@/components/layout/adaptive-columns';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Icon, IconTile, Notice, ui, type IconName } from '@/components/ui/primitives';
import { TeacherIntroduction } from '@/components/ui/teacher-introduction';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, radius, size, space } from '@/constants/theme';
import { DeleteAccountControl } from '@/features/auth/delete-account-control';
import { useStudentSession } from '@/features/auth/student-session-provider';

const logo: number = require('../../../assets/images/axzell-mark.webp');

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
    <ScreenContainer tab layout="workspace" title={ta.aboutTab}>
      <AdaptiveColumns primary={<>
          {profile ? (
            <View style={[styles.grouped, styles.profile]}>
              <View style={styles.avatar}>
                <Icon name="person-outline" size={24} color={colors.primaryDark} />
              </View>
              <View style={ui.grow}>
                <AppText variant="heading" accessibilityRole="header">{profile.name}</AppText>
                <AppText variant="small" color={colors.muted}>{ta.grade(profile.grade)}</AppText>
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>{ta.support}</AppText>
            <View style={styles.grouped}>
              <AboutRow icon="help-circle-outline" title={ta.getHelp} href="/support" />
              <AboutRow icon="shield-checkmark-outline" title={ta.privacy} text={academy.privacy} divider href="/privacy" />
              {academy.contact ? <AboutRow icon="mail-outline" title={ta.contact} text={academy.contact} divider /> : null}
            </View>
          </View>

      </>} secondary={<>
          {profile ? (
            <View style={styles.section}>
              <AppText variant="heading" accessibilityRole="header" color={colors.textStrong}>{ta.account}</AppText>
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

          <TeacherIntroduction />
          <View style={styles.brand}>
            <Image source={academy.logo ? { uri: academy.logo } : logo}
              style={styles.logo} resizeMode="contain" accessible={false} />
            <View style={ui.grow}>
              <AppText variant="label" color={colors.textStrong}>{academy.name}</AppText>
              <AppText variant="small" color={colors.muted}>{ta.tagline}</AppText>
              <AppText variant="small" color={colors.muted}>{ta.version} {academy.version}</AppText>
            </View>
          </View>
      </>} />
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
  title: string;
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
      <IconTile name={icon} tone={destructive ? 'rose' : 'sage'} compact />
      <View style={ui.grow}>
        <AppText variant="label" color={destructive ? tint : colors.textStrong}>{title}</AppText>
        {text ? <AppText variant="small" color={colors.muted}>{text}</AppText> : null}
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
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md },
  avatar: {
    width: size.touch, height: size.touch, borderRadius: radius.pill,
    backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.md, paddingVertical: space.xs },
  logo: { width: size.tile, height: size.tile, borderRadius: radius.small },
  section: { gap: space.xs },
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
    marginStart: 56,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    minHeight: size.button,
  },
  pressed: { backgroundColor: colors.input },
  disabled: { opacity: 0.5 },
});
