import type { ReactNode } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, radius } from '@/constants/theme';
import { ta } from '@/constants/tamil';
import { AppText, IconButton, ui } from './primitives';

export function Overlay({ title, children, close, wide, dismissible = true }: {
  title: string; children: ReactNode; close: () => void; wide?: boolean; dismissible?: boolean;
}) {
  return <Modal visible transparent animationType="fade" supportedOrientations={['portrait', 'landscape']} onRequestClose={dismissible ? close : () => {}}>
    <SafeAreaView style={styles.backdrop}>
      <View accessibilityViewIsModal style={[styles.dialog, wide && styles.wide]}>
        <View style={[ui.row, styles.header]}>
          <AppText accessibilityRole="header" variant="heading" style={ui.grow}>{title}</AppText>
          {dismissible && <IconButton label={ta.close} icon="close" onPress={close} />}
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} bounces={false}>
          {children}
        </ScrollView>
      </View>
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 12, backgroundColor: colors.backdrop,
  },
  dialog: {
    width: '100%', maxWidth: 460, maxHeight: '100%', backgroundColor: colors.white,
    borderRadius: radius.card, overflow: 'hidden',
  },
  wide: { maxWidth: 740 },
  header: { padding: 14, borderBottomWidth: 1, borderColor: colors.line },
  content: { padding: 14, gap: 12 },
});
