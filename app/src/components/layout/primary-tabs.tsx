import { Tabs } from 'expo-router/js-tabs';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Icon, type IconName } from '@/components/ui/primitives';
import { ta } from '@/constants/tamil';
import { colors, radius, size, space } from '@/constants/theme';
import { useResponsiveLayout } from '@/hooks/use-responsive-layout';

function tab(title: string, activeIcon: IconName, inactiveIcon: IconName, navigation: 'bottom' | 'rail' | 'sidebar', measureLabel: (title: string, height: number) => void) {
  const sidebar = navigation === 'sidebar';
  return {
    title,
    tabBarAccessibilityLabel: title,
    tabBarIcon: ({ focused }: { focused: boolean }) => (
      <View style={[styles.iconPill, sidebar && styles.sidebarIcon, focused && !sidebar && styles.activeIconPill]}>
        <Icon name={focused ? activeIcon : inactiveIcon} color={focused ? colors.primaryDark : colors.textStrong} size={size.icon} />
      </View>
    ),
    tabBarLabel: ({ focused }: { focused: boolean }) => (
      <AppText color={focused ? colors.primaryDark : colors.muted} variant="small"
        onLayout={navigation === 'bottom' ? ({ nativeEvent }) => measureLabel(title, nativeEvent.layout.height) : undefined}
        style={[styles.label, sidebar && styles.sidebarLabel, navigation === 'bottom' && styles.bottomLabel, focused && styles.labelActive]}>{title}</AppText>
    ),
  };
}

export default function PrimaryTabs() {
  const { fontScale, navigation, short } = useResponsiveLayout();
  const { bottom, left } = useSafeAreaInsets();
  const side = navigation !== 'bottom';
  const sidebar = navigation === 'sidebar';
  const bottomPad = Math.max(bottom, space.sm);
  const [labelHeights, setLabelHeights] = useState<Record<string, number>>({});
  function measureLabel(title: string, height: number) {
    const rounded = Math.ceil(height);
    setLabelHeights((current) => current[title] === rounded ? current : { ...current, [title]: rounded });
  }
  const bottomHeight = Math.max(
    (short ? 56 : 64) + bottomPad + Math.max(0, fontScale - 1) * 48,
    28 + space.md + bottomPad + Math.max(0, ...Object.values(labelHeights)),
  );
  const sideWidth = (sidebar ? 200 : 104) * Math.max(1, fontScale) + left;

  return (
    <Tabs backBehavior="history" screenOptions={{
      headerShown: false,
      tabBarHideOnKeyboard: true,
      tabBarPosition: side ? 'left' : 'bottom',
      tabBarVariant: side ? 'material' : 'uikit',
      tabBarActiveTintColor: colors.primaryDark,
      tabBarInactiveTintColor: colors.muted,
      tabBarActiveBackgroundColor: sidebar ? colors.sage : 'transparent',
      tabBarLabelPosition: sidebar ? 'beside-icon' : 'below-icon',
      tabBarItemStyle: { minHeight: size.touch, ...(side ? { marginBottom: space.xs } : {}) },
      tabBarStyle: {
        backgroundColor: colors.paper,
        borderColor: colors.line,
        ...(side ? { width: sideWidth, minWidth: sideWidth, flexShrink: 0 } : {
          borderTopWidth: StyleSheet.hairlineWidth,
          height: bottomHeight,
          paddingTop: space.xs, paddingBottom: bottomPad,
        }),
      },
    }}>
      <Tabs.Screen name="index" options={tab(ta.home, 'home', 'home-outline', navigation, measureLabel)} />
      <Tabs.Screen name="practice" options={tab(ta.practiceTab, 'book', 'book-outline', navigation, measureLabel)} />
      <Tabs.Screen name="recordings" options={tab(ta.videosTab, 'videocam', 'videocam-outline', navigation, measureLabel)} />
      <Tabs.Screen name="about" options={tab(ta.aboutTab, 'information-circle', 'information-circle-outline', navigation, measureLabel)} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconPill: { width: size.touch, height: 28, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  sidebarIcon: { width: 24, height: 28 },
  bottomLabel: { fontSize: 12 },
  sidebarLabel: { fontSize: 14, lineHeight: 20, marginLeft: space.sm, textAlign: 'left' },
  activeIconPill: { backgroundColor: colors.sage },
  label: { textAlign: 'center', fontSize: 12, lineHeight: 17, flexShrink: 1, maxWidth: '100%' },
  labelActive: { fontWeight: '600' },
});
