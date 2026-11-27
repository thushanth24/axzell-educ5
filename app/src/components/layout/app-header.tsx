import { Image, StyleSheet, View } from 'react-native';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, contentWidth } from '@/constants/theme';
import { AppText, IconButton, ui } from '@/components/ui/primitives';

const mark: number = require('../../../assets/images/axzell-mark.webp');

export function AppHeader({ title, subtitle, back }: { title?: string; subtitle?: string; back?: () => void }) {
  return <View style={styles.background}>
    <View style={styles.inner}>
      {back ? <IconButton label={ta.back} icon="chevron-back" onPress={back} />
        : <View style={styles.brandMark}>
            <Image source={academy.logo ? { uri: academy.logo } : mark} style={styles.logo} resizeMode="contain" accessible={false} />
          </View>}
      <View style={ui.grow}>
        <AppText variant="heading" accessibilityRole="header">{title ?? academy.name}</AppText>
        {(subtitle || !title) && <AppText variant="small" color={colors.muted}>{subtitle ?? ta.tagline}</AppText>}
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  background: { backgroundColor: colors.paper, borderBottomWidth: 1, borderBottomColor: colors.line },
  inner: {
    width: '100%', maxWidth: contentWidth, alignSelf: 'center', flexDirection: 'row',
    alignItems: 'center', gap: 11, paddingHorizontal: 16, paddingVertical: 10,
  },
  brandMark: {
    width: 48, height: 48, borderRadius: 14, backgroundColor: colors.white,
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
    borderColor: colors.line, borderWidth: 1, padding: 3,
  },
  logo: { width: '100%', height: '100%', backgroundColor: colors.white },
});
