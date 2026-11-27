import { Image, StyleSheet, View } from 'react-native';
import { academy } from '@/constants/academy';
import { ta } from '@/constants/tamil';
import { colors, contentWidth } from '@/constants/theme';
import { AppText, Icon, IconButton, ui } from '@/components/ui/primitives';

export function AppHeader({ title, subtitle, back }: { title?: string; subtitle?: string; back?: () => void }) {
  return <View style={styles.background}>
    <View style={styles.inner}>
      {back ? <IconButton label={ta.back} icon="chevron-back" onPress={back} />
        : <View style={styles.brandMark}>
            {academy.logo ? <Image source={{ uri: academy.logo }} style={styles.logo} resizeMode="contain" accessible={false} />
              : <Icon name="book-outline" color={colors.white} size={22} />}
          </View>}
      <View style={ui.grow}>
        <AppText variant="heading" accessibilityRole="header">{title ?? academy.name}</AppText>
        {(subtitle || !title) && <AppText variant="small" color={colors.muted}>{subtitle ?? ta.tagline}</AppText>}
      </View>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  background: { backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.line },
  inner: {
    width: '100%', maxWidth: contentWidth, alignSelf: 'center', flexDirection: 'row',
    alignItems: 'center', gap: 11, paddingHorizontal: 16, paddingVertical: 8,
  },
  brandMark: {
    width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primary,
    overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
  },
  logo: { width: '100%', height: '100%', backgroundColor: colors.white },
});
