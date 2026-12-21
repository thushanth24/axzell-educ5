import { Link, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { AdaptiveColumns } from '@/components/layout/adaptive-columns';
import { ScreenContainer } from '@/components/layout/screen-container';
import { AppText, Badge, Icon, IconTile, Notice, ui, type IconName } from '@/components/ui/primitives';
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
          <View style={styles.brand}>
            <View style={styles.brandIdentity}>
              <View style={styles.logoTile}>
                <Image source={academy.logo ? { uri: academy.logo } : logo}
                  style={styles.logo} resizeMode="contain" accessible={false} />
              </View>
              <View style={styles.brandCopy}>
                <AppText variant="title" accessibilityRole="header" color={colors.white}>{academy.name}</AppText>
                <AppText variant="small" color={colors.onForest}>{ta.tagline}</AppText>
              </View>
            </View>
            <View style={styles.version}>
              <Icon name="information-circle-outline" size={16} color={colors.gold} />
              <AppText variant="small" color={colors.onForest} style={ui.grow}>{ta.version} {academy.version}</AppText>
            </View>
          </View>

          {profile ? (
            <View style={[styles.grouped, styles.profile]}>
              <View style={styles.avatar}>
                <Icon name="person-outline" size={26} color={colors.primaryDark} />
              </View>
              <View style={styles.profileCopy}>
                <AppText variant="heading" accessibilityRole="header">{profile.name}</AppText>
                <Badge label={ta.grade(profile.grade)} tone={profile.grade === 5 ? 'yellow' : 'sage'} />
              </View>
            </View>
          ) : null}

          <TeacherIntroduction />
      </>} secondary={<>
          <View style={styles.section}>
            <AppText variant="label" accessibilityRole="header" color={colors.muted} style={styles.sectionTitle}>{ta.support}</AppText>
            <View style={styles.grouped}>
              <AboutRow icon="help-circle-outline" title={ta.getHelp} href="/support" tone="sky" />
              <AboutRow icon="shield-checkmark-outline" title={ta.privacy} text={academy.privacy} divider href="/privacy" />
              {academy.contact ? <AboutRow icon="mail-outline" title={ta.contact} text={academy.contact} tone="neutral" divider /> : null}
            </View>
          </View>

          {profile ? (
            <View style={styles.section}>
              <AppText variant="label" accessibilityRole="header" color={colors.muted} style={styles.sectionTitle}>{ta.account}</AppText>
              {error ? <Notice alert>{ta.signOutError}</Notice> : null}
              <View style={styles.grouped}>
                <AboutRow icon="log-out-outline" title={ta.signOut} tone="neutral" busy={busy} onPress={() => void leaveProfile()} />
                <DeleteAccountControl
                  disabled={busy}
                  renderTrigger={(showConfirmation) => (
                    <AboutRow icon="trash-outline" title={ta.deleteAccount} divider destructive disabled={busy} onPress={showConfirmation} />
                  )}
                />
              </View>
            </View>
          ) : null}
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
  tone = 'sage',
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
  tone?: 'sage' | 'sky' | 'neutral';
}) {
  const [focused, setFocused] = useState(false);
  const tint = destructive ? colors.red : colors.primaryDark;
  const content = (
    <>
      <IconTile name={icon} tone={destructive ? 'rose' : tone} />
      <View style={ui.grow}>
        <AppText variant="label" color={destructive ? tint : colors.textStrong}>{title}</AppText>
        {text ? <AppText variant="small" color={colors.muted}>{text}</AppText> : null}
      </View>
      {href ? <Icon name="chevron-forward" size={17} color={colors.muted} /> : null}
      {busy ? <ActivityIndicator size="small" color={tint} /> : null}
    </>
  );

  return (
    <View>
      {divider ? <View style={styles.insetDivider} /> : null}
      {href ? (
        <Link href={href} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={title}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
            {({ pressed }) => <View style={[styles.row, pressed && styles.pressed, focused && styles.focused]}>{content}</View>}
          </Pressable>
        </Link>
      ) : onPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={title}
          accessibilityState={{ busy, disabled: disabled || busy }}
          disabled={disabled || busy}
          onPress={onPress}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={({ pressed }) => [styles.row, pressed && styles.pressed, focused && styles.focused, disabled && styles.disabled]}
        >
          {content}
        </Pressable>
      ) : <View style={styles.row}>{content}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  brand: {
    backgroundColor: colors.forest,
    borderRadius: radius.hero,
    padding: space.xl,
    gap: space.lg,
  },
  brandIdentity: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  brandCopy: { flex: 1, minWidth: 0, gap: space.xs },
  logoTile: {
    width: 64, height: 64, backgroundColor: colors.white,
    borderRadius: radius.card, padding: space.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  logo: { width: '100%', height: '100%' },
  version: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm,
    paddingTop: space.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.forestLine,
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.lg },
  profileCopy: { flex: 1, minWidth: 0, gap: space.xs },
  avatar: {
    width: 56, height: 56, borderRadius: radius.pill,
    backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center',
  },
  section: { gap: space.sm },
  sectionTitle: { marginStart: space.xs },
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
    marginStart: space.lg + size.tile + space.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
    minHeight: 64,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  pressed: { backgroundColor: colors.input },
  focused: { borderColor: colors.focus, borderRadius: radius.control },
  disabled: { opacity: 0.5 },
});
