import { ActivityIndicator } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors } from '@/constants/theme';
import { AppText, Button, IconTile, Panel, ui } from './primitives';

export function LoadingState({ label = ta.loading }: { label?: string }) {
  return <Panel style={ui.center}>
    <ActivityIndicator color={colors.primary} size="large" />
    <AppText accessibilityLiveRegion="polite" color={colors.muted} style={ui.centerText}>{label}</AppText>
  </Panel>;
}

export function EmptyState({ message, label, action }: { message: string; label?: string; action?: () => void }) {
  return <Panel style={ui.center}>
    <IconTile name="file-tray-outline" />
    <AppText variant="heading" style={ui.centerText}>{message}</AppText>
    {label && action && <Button label={label} onPress={action} variant="secondary" />}
  </Panel>;
}

export function ErrorState({ message = ta.error, retry }: { message?: string; retry?: () => void }) {
  return <Panel style={ui.center}>
    <IconTile name="alert-circle-outline" tone="rose" />
    <AppText accessibilityRole="alert" variant="heading" style={ui.centerText}>{message}</AppText>
    {message === ta.error && <AppText color={colors.muted} style={ui.centerText}>{ta.connection}</AppText>}
    {retry && <Button label={ta.retry} onPress={retry} />}
  </Panel>;
}
