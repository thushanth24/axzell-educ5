import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextProps, type ViewStyle } from 'react-native';
import { colors, font, radius } from '@/constants/theme';
import { ta } from '@/constants/tamil';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type Tone = 'purple' | 'mint' | 'yellow' | 'rose';
const tones = {
  purple: [colors.purple, colors.primaryDark], mint: [colors.mint, colors.green],
  yellow: [colors.yellow, colors.yellowText], rose: [colors.rose, colors.red],
} as const;

export function Icon({ name, size = 22, color = colors.primaryDark }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons accessible={false} aria-hidden name={name} size={size} color={color} />;
}

export function IconTile({ name, tone = 'purple', compact = false }: { name: IconName; tone?: Tone; compact?: boolean }) {
  const [backgroundColor, color] = tones[tone];
  return <View style={[styles.iconTile, compact && styles.iconCompact, { backgroundColor }]}><Icon name={name} color={color} size={compact ? 20 : 25} /></View>;
}

type Variant = 'body' | 'small' | 'label' | 'heading' | 'title' | 'hero';
export function AppText({ variant = 'body', color = colors.text, style, ...props }: TextProps & { variant?: Variant; color?: string }) {
  return <Text accessibilityLanguage="ta-LK" {...props} style={[styles[variant], { color }, style]} />;
}

export type ButtonProps = {
  label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'plain';
  icon?: IconName; disabled?: boolean; busy?: boolean; accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, variant = 'primary', icon, disabled, busy, accessibilityLabel, style }: ButtonProps) {
  const color = variant === 'primary' ? colors.white : colors.primaryDark;
  return <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label}
    accessibilityState={{ disabled: !!disabled || !!busy, busy: !!busy }} disabled={disabled || busy}
    onPress={onPress} style={({ pressed }) => [
      styles.button, variant === 'primary' ? styles.primary : variant === 'secondary' ? styles.secondary : null,
      pressed && styles.pressed, (disabled || busy) && styles.disabled, style,
    ]}>
    {busy ? <ActivityIndicator color={color} /> : icon && <Icon name={icon} size={18} color={color} />}
    <AppText variant="label" color={color} style={styles.buttonLabel}>{label}</AppText>
  </Pressable>;
}

export function IconButton({ label, icon, onPress }: { label: string; icon: IconName; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
    <Icon name={icon} />
  </Pressable>;
}

export function Panel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Notice({ children, alert = false }: { children: ReactNode; alert?: boolean }) {
  return <View accessibilityRole={alert ? 'alert' : undefined} style={[styles.notice, alert && styles.noticeAlert]}>
    <Icon name={alert ? 'alert-circle-outline' : 'information-circle-outline'} size={19} color={alert ? colors.red : colors.yellowText} />
    <AppText variant="small" color={alert ? colors.red : colors.yellowText} style={styles.noticeText}>{children}</AppText>
  </View>;
}

export function DemoNotice() {
  return <Notice><AppText variant="label" color={colors.yellowText}>{ta.demoTitle}{'\n'}</AppText>{ta.demo}</Notice>;
}

export const ui = StyleSheet.create({
  stack: { gap: 12 },
  stackSmall: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  grow: { flex: 1, minWidth: 0 },
  center: { alignItems: 'center', justifyContent: 'center' },
  centerText: { textAlign: 'center' },
});

const styles = StyleSheet.create({
  body: { fontFamily: font.regular, fontSize: 16, lineHeight: 26 },
  small: { fontFamily: font.medium, fontSize: 13, lineHeight: 22 },
  label: { fontFamily: font.bold, fontSize: 14, lineHeight: 23 },
  heading: { fontFamily: font.bold, fontSize: 19, lineHeight: 30 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 38 },
  hero: { fontFamily: font.bold, fontSize: 29, lineHeight: 43 },
  iconTile: {
    width: 52, height: 52, borderRadius: radius.icon, alignItems: 'center', justifyContent: 'center',
  },
  iconCompact: { width: 42, height: 42, borderRadius: 12 },
  button: {
    minHeight: 49, borderRadius: radius.control, paddingHorizontal: 13, paddingVertical: 10,
    borderWidth: 1, borderColor: 'transparent', flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 7,
  },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.white, borderColor: '#d9ccef' },
  buttonLabel: { textAlign: 'center', flexShrink: 1 },
  pressed: { opacity: 0.77 },
  disabled: { opacity: 0.54 },
  iconButton: {
    minWidth: 46, minHeight: 46, alignItems: 'center', justifyContent: 'center',
    borderRadius: radius.control, backgroundColor: colors.purple,
  },
  panel: {
    borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, backgroundColor: colors.white,
    padding: 16, gap: 12,
  },
  notice: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: colors.yellow,
    borderColor: colors.yellowLine, borderWidth: 1, borderRadius: radius.control, padding: 10,
  },
  noticeAlert: { backgroundColor: colors.rose, borderColor: colors.redLine },
  noticeText: { flex: 1 },
});
