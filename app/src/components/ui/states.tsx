import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ta } from '@/constants/tamil';
import { colors, space } from '@/constants/theme';
import { AppText, Button, IconTile, Panel, ui, type IconName } from './primitives';

export function LoadingState({ label = ta.loading }: { label?: string }) {
  return <Panel style={[styles.loading, { backgroundColor: colors.sky }]}>
    <ActivityIndicator color={colors.primary} accessible={false} />
    <AppText accessibilityLiveRegion="polite" color={colors.muted} style={ui.grow}>{label}</AppText>
  </Panel>;
}

export function EmptyState({ message, label, action, icon = 'file-tray-outline', detail }: {
  message: string; label?: string; action?: () => void; icon?: IconName; detail?: string;
}) {
  return <Panel style={styles.message}>
    <IconTile name={icon} tone="sky" />
    <View style={styles.copy}>
      <AppText variant="heading" accessibilityRole="header">{message}</AppText>
      {detail && <AppText color={colors.muted}>{detail}</AppText>}
    </View>
    {label && action && <Button label={label} onPress={action} variant="primary" style={styles.action} />}
  </Panel>;
}

export function ErrorState({ message = ta.error, retry, offline = false }: {
  message?: string; retry?: () => void; offline?: boolean;
}) {
  return <Panel style={styles.message}>
    <IconTile name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'} tone={offline ? 'yellow' : 'rose'} />
    <View style={styles.copy} accessibilityLiveRegion="polite">
      <AppText accessibilityRole="alert" variant="heading">{offline ? ta.connectionTitle : message}</AppText>
      {(offline || message === ta.error) && <AppText color={colors.muted}>{ta.connection}</AppText>}
    </View>
    {retry && <Button label={ta.retry} onPress={retry} icon="refresh-outline" variant="primary" style={styles.action} />}
  </Panel>;
}

const styles = StyleSheet.create({
  loading: { flexDirection: 'row', alignItems: 'center', minHeight: 80, padding: space.xl },
  message: { gap: space.md, alignItems: 'flex-start', padding: space.xl },
  copy: { gap: space.xs, alignSelf: 'stretch' },
  action: { alignSelf: 'stretch' },
});
